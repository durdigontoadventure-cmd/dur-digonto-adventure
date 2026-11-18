import { useState, useEffect } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';

export default function StoryViewer({ stories, initialIndex = 0, onClose }) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [progress, setProgress] = useState(0);

  // ✅ বর্তমানে দেখানো স্টোরি
  const currentStory = stories[currentIndex];

  // ✅ ১. ছবি বা ভিডিওর লিংক বের করার সবচেয়ে শক্তিশালী লজিক
  let mediaUrl = '';
  if (currentStory) {
    if (typeof currentStory.media === 'string') {
      mediaUrl = currentStory.media;
    } else if (Array.isArray(currentStory.media) && currentStory.media.length > 0) {
      mediaUrl = typeof currentStory.media[0] === 'string' ? currentStory.media[0] : currentStory.media[0]?.url;
    } else {
      mediaUrl = currentStory.mediaUrl || currentStory.image || currentStory.imageUrl || currentStory.url || currentStory.cover;
    }
  }

  const storyText = currentStory?.text || currentStory?.caption || currentStory?.content;
  const authorName = currentStory?.authorName || currentStory?.name || 'User';
  const authorAvatar = currentStory?.authorAvatar || currentStory?.avatar || `https://ui-avatars.com/api/?name=${authorName}`;
  
  const isVideo = currentStory?.type === 'video' || 
                  mediaUrl?.toLowerCase().endsWith('.mp4') || 
                  mediaUrl?.toLowerCase().endsWith('.webm');

  // ✅ ২. অটো-স্লাইড লজিক (৫ সেকেন্ড পর)
  useEffect(() => {
    setProgress(0);
    if (!currentStory) return;

    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(timer);
          if (currentIndex < stories.length - 1) {
            setCurrentIndex((i) => i + 1);
          } else {
            onClose();
          }
          return 100;
        }
        return prev + 2;
      });
    }, 100);

    return () => clearInterval(timer);
  }, [currentIndex, currentStory, stories.length, onClose]);

  // ✅ ৩. ম্যানুয়ালি পরিবর্তনের ফাংশন
  const handleNext = (e) => {
    if (e) e.stopPropagation();
    if (currentIndex < stories.length - 1) {
      setCurrentIndex((i) => i + 1);
    } else {
      onClose();
    }
  };

  const handlePrev = (e) => {
    if (e) e.stopPropagation();
    if (currentIndex > 0) {
      setCurrentIndex((i) => i - 1);
    }
  };

  if (!currentStory) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-black flex items-center justify-center">
      
      <div className="relative w-full max-w-md h-full md:h-[90vh] md:rounded-2xl overflow-hidden bg-gray-900 flex flex-col">
        
        {/* ✅ ৪. প্রোগ্রেস বার */}
        <div className="absolute top-2 left-2 right-2 z-30 flex gap-1">
          {stories.map((_, idx) => (
            <div key={idx} className="h-1 bg-white/30 rounded-full flex-1 overflow-hidden">
              <div 
                className="h-full bg-white transition-all duration-100" 
                style={{ width: idx < currentIndex ? '100%' : idx === currentIndex ? `${progress}%` : '0%' }} 
              />
            </div>
          ))}
        </div>

        {/* হেডার (প্রোফাইল ও ক্লোজ) */}
        <div className="absolute top-6 left-4 right-4 z-30 flex justify-between items-center text-white">
          <div className="flex items-center gap-2">
            <img 
              src={authorAvatar} 
              className="w-8 h-8 rounded-full border border-white object-cover" 
              alt="" 
            />
            <span className="text-sm font-semibold drop-shadow-md">{authorName}</span>
          </div>
          <button onClick={onClose} className="p-2 bg-black/40 hover:bg-black/60 rounded-full backdrop-blur-sm transition">
            <X size={20} />
          </button>
        </div>

        {/* ✅ ৫. মিডিয়া (ছবি বা ভিডিও) */}
        <div className="flex-1 relative flex items-center justify-center p-2">
          
          {mediaUrl ? (
            isVideo ? (
              <video src={mediaUrl} autoPlay controls className="w-full h-full object-contain rounded-lg" />
            ) : (
              <img 
                src={mediaUrl} 
                className="w-full h-full object-contain rounded-lg" 
                alt="Story" 
                onError={(e) => {
                  console.log("Image failed to load:", mediaUrl);
                  e.target.style.display = 'none'; // ছবি না আসলে হাইড করে দিবে
                }}
              />
            )
          ) : (
            // যদি ছবি না থাকে, শুধু লেখা দেখাবে
            <div className="text-center text-white px-4">
              {storyText ? (
                <h2 className="text-2xl md:text-3xl font-bold leading-snug">{storyText}</h2>
              ) : (
                <div>
                  <p className="text-lg font-bold mb-2">⚠️ কোনো কন্টেন্ট নেই</p>
                  <p className="text-sm text-gray-300">ছবি বা ভিডিওর লিংক পাওয়া যায়নি।</p>
                </div>
              )}
            </div>
          )}

          {/* ✅ ৬. বাম ও ডান দিকে ক্লিক করার জন্য জায়গা (ম্যানুয়াল পরিবর্তন) */}
          <div className="absolute inset-y-0 left-0 w-1/3 z-40 cursor-pointer" onClick={handlePrev} />
          <div className="absolute inset-y-0 right-0 w-1/3 z-40 cursor-pointer" onClick={handleNext} />

          {/* ম্যানুয়ালি পরিবর্তনের জন্য ছোট তীরচিহ্ন (মোবাইলে বোঝার সুবিধার্থে) */}
          <button onClick={handlePrev} className="absolute left-2 top-1/2 -translate-y-1/2 z-50 bg-black/20 p-2 rounded-full text-white/50 hover:bg-black/50 hover:text-white transition">
             <ChevronLeft size={24} />
          </button>
          <button onClick={handleNext} className="absolute right-2 top-1/2 -translate-y-1/2 z-50 bg-black/20 p-2 rounded-full text-white/50 hover:bg-black/50 hover:text-white transition">
             <ChevronRight size={24} />
          </button>

        </div>
      </div>
    </div>
  );
}