import { 
  collection, doc, getDoc, getDocs, setDoc, updateDoc, addDoc, 
  query, where, orderBy, onSnapshot, serverTimestamp, increment 
} from "firebase/firestore";
// ✅ পাথ ঠিক করা হয়েছে (আপনার ফায়ারবেস কনফিগ ফাইলের সঠিক পাথ দিন)
import { db } from "./config"; // যদি config.js একই ফোল্ডারে থাকে

// ✅ চ্যাট তৈরি বা খুঁজে বের করা
export const getOrCreateChat = async (currentUser, otherUser, tripId = null) => {
  if (!currentUser || !otherUser) throw new Error("User missing");
  if (currentUser.uid === otherUser.uid) throw new Error("Cannot chat with yourself");

  const chatsRef = collection(db, "conversations");
  // ✅ index এরর এড়াতে where("participants", "array-contains") বাদ দেওয়া হলো
  const q = query(chatsRef); 
  const snap = await getDocs(q);

  let existingChat = null;
  snap.forEach((d) => {
    const data = d.data();
    // ক্লায়েন্ট সাইডে চেক করা হচ্ছে
    if (data.participants?.includes(currentUser.uid) && data.participants?.includes(otherUser.uid) && data.tripId === tripId) {
      existingChat = { id: d.id, ...data };
    }
  });

  if (existingChat) return existingChat.id;

  // নতুন চ্যাট তৈরি
  const newChatRef = doc(chatsRef);
  await setDoc(newChatRef, {
    participants: [currentUser.uid, otherUser.uid],
    participantInfo: {
      [currentUser.uid]: { name: currentUser.displayName || "User", photoURL: currentUser.photoURL || "" },
      [otherUser.uid]: { name: otherUser.name || otherUser.displayName || "User", photoURL: otherUser.photoURL || "" },
    },
    tripId: tripId,
    lastMessage: "",
    lastMessageAt: serverTimestamp(),
    lastSenderId: "",
    unreadCount: { [currentUser.uid]: 0, [otherUser.uid]: 0 },
    createdAt: serverTimestamp(),
  });

  return newChatRef.id;
};

// ✅ ইউজারের সব চ্যাট রিয়েল-টাইমে লোড করা (Index Fix)
export const subscribeUserChats = (uid, callback) => {
  // ✅ এখানেও where("participants", "array-contains") বাদ দিয়ে সব ডাটা এনে ফিল্টার করা হচ্ছে
  const q = query(collection(db, "conversations"));
  
  return onSnapshot(q, (snap) => {
    const chats = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter(chat => chat.participants?.includes(uid)); // ক্লায়েন্ট সাইডে ফিল্টার

    chats.sort((a, b) => (b.lastMessageAt?.toMillis?.() || 0) - (a.lastMessageAt?.toMillis?.() || 0));
    callback(chats);
  });
};

// ✅ নির্দিষ্ট চ্যাটের মেসেজ রিয়েল-টাইমে লোড করা
export const subscribeMessages = (chatId, callback) => {
  // ✅ এখানে orderBy থাকায় ইনডেক্স লাগতে পারে, তাই ডিফল্টভাবে সর্ট করে নিচ্ছি
  const q = query(collection(db, "conversations", chatId, "messages"));
  return onSnapshot(q, (snap) => {
    const msgs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    // ক্লায়েন্ট সাইডে টাইম অনুযায়ী সর্ট
    msgs.sort((a, b) => (a.createdAt?.toMillis?.() || 0) - (b.createdAt?.toMillis?.() || 0));
    callback(msgs);
  });
};

// ✅ মেসেজ পাঠানো (টেক্সট বা ইমেজ)
export const sendMessage = async (chatId, senderId, receiverId, payload) => {
  const { text = "", mediaUrl = "", type = "text" } = payload;

  await addDoc(collection(db, "conversations", chatId, "messages"), {
    senderId, text, mediaUrl, type, createdAt: serverTimestamp(), seen: false,
  });

  await updateDoc(doc(db, "conversations", chatId), {
    lastMessage: type === "text" ? text : `📎 ${type}`,
    lastMessageAt: serverTimestamp(),
    lastSenderId: senderId,
    [`unreadCount.${receiverId}`]: increment(1),
  });
};

// ✅ মেসেজ সিন (Seen) করা
export const markChatAsSeen = async (chatId, currentUid) => {
  await updateDoc(doc(db, "conversations", chatId), {
    [`unreadCount.${currentUid}`]: 0,
  });

  const q = query(
    collection(db, "conversations", chatId, "messages"),
    where("senderId", "!=", currentUid),
    where("seen", "==", false)
  );
  const snap = await getDocs(q);
  snap.forEach(async (d) => {
    await updateDoc(doc(db, "conversations", chatId, "messages", d.id), { seen: true });
  });
};