import { useState, useEffect } from 'react';
import { Plus } from 'lucide-react';
import { collection, query, where, onSnapshot, Timestamp } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import CreateStoryModal from './CreateStoryModal';
import StoryViewer from './StoryViewer';

export default function StoryBar() {
  const { user, profile } = useAuth();
  const [stories, setStories] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [viewingStories, setViewingStories] = useState(null); // ক্লিক করা ইউজারের স্টোরি লিস্ট
  const [viewingIndex, setViewingIndex] = useState(0);

  useEffect(() => {
    // ২৪ ঘণ্টার ভেতরের স্টোরিগুলো লোড করা
    const now = Timestamp.now();
    const q = query(
      collection(db, 'stories'),
      where('expiresAt', '>', now)
    );

    const unsub = onSnapshot(q, (snap) => {
      const allStories = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      // ইউজার অনুযায়ী গ্রুপ করা
      const grouped = allStories.reduce((acc, story) => {
        if (!acc[story.authorId]) {
          acc[story.authorId] = {
            authorId: story.authorId,
            authorName: story.authorName,
            authorAvatar: story.authorAvatar,
            stories: []
          };
        }
        acc[story.authorId].stories.push(story);
        return acc;
      }, {});
      
      setStories(Object.values(grouped));
    });

    return unsub;
  }, []);

  const handleOpenStory = (userStories, index) => {
    setViewingStories(userStories);
    setViewingIndex(index);
  };

  return (
    <>
      <div className="card p-3 flex gap-4 overflow-x-auto">
        {/* Your Story Button */}
        {user && (
          <button onClick={() => setShowCreate(true)} className="flex flex-col items-center gap-1 flex-shrink-0">
            <div className="w-16 h-16 rounded-full border-2 border-dashed border-dda-green flex items-center justify-center relative overflow-hidden">
              <img src={profile?.avatar || `https://ui-avatars.com/api/?name=${profile?.name}`} className="w-full h-full object-cover opacity-50" alt="" />
              <Plus size={20} className="absolute text-white bg-dda-green rounded-full p-0.5" />
            </div>
            <span className="text-[10px] text-gray-500">Your Story</span>
          </button>
        )}

        {/* Other Stories */}
        {stories.map((userStory) => (
          <button 
            key={userStory.authorId} 
            onClick={() => handleOpenStory(userStory.stories, 0)}
            className="flex flex-col items-center gap-1 flex-shrink-0"
          >
            <div className="w-16 h-16 rounded-full p-0.5 bg-gradient-to-tr from-dda-green to-dda-orange">
              <img
                src={userStory.authorAvatar || `https://ui-avatars.com/api/?name=${userStory.authorName}`}
                className="w-full h-full rounded-full object-cover border-2 border-white dark:border-gray-900"
                alt=""
              />
            </div>
            <span className="text-[10px] truncate w-16 text-center">{userStory.authorName}</span>
          </button>
        ))}
      </div>

      {showCreate && <CreateStoryModal onClose={() => setShowCreate(false)} />}
      
      {viewingStories && (
        <StoryViewer 
          stories={viewingStories} 
          initialIndex={viewingIndex} 
          onClose={() => setViewingStories(null)} 
        />
      )}
    </>
  );
}