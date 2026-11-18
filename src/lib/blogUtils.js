// Reading time calculation
export const calculateReadingTime = (content) => {
  const wordsPerMinute = 200;
  const wordCount = content.trim().split(/\s+/).length;
  return Math.ceil(wordCount / wordsPerMinute);
};

// Generate slug from title
export const generateSlug = (title) => {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^\w\s\u0980-\u09FF-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
};

// Truncate text
export const truncate = (text, length = 150) => {
  if (text.length <= length) return text;
  return text.substring(0, length).trim() + '...';
};

// Categories
export const BLOG_CATEGORIES = [
  { id: 'travel-guide', name: 'Travel Guide', icon: '📖', color: 'bg-brand-green' },
  { id: 'travel-story', name: 'Travel Stories', icon: '✍️', color: 'bg-brand-blue' },
  { id: 'budget-tips', name: 'Budget & Tips', icon: '💰', color: 'bg-brand-orange' },
  { id: 'adventure-nature', name: 'Adventure & Nature', icon: '🏔️', color: 'bg-purple-500' },
];

// Districts list
export const BLOG_DISTRICTS = [
  'ঢাকা', 'চট্টগ্রাম', 'খুলনা', 'রাজশাহী', 'বরিশাল', 'সিলেট', 'রংপুর', 'ময়মনসিংহ',
  'কক্সবাজার', 'বান্দরবান', 'রাঙ্গামাটি', 'খাগড়াছড়ি', 'সুনামগঞ্জ', 'মৌলভীবাজার',
];