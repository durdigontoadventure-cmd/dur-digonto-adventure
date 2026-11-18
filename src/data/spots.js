export const spotsData = [
  // Hill & Mountains
  { id: 'sajek-valley', name: 'সাজেক ভ্যালি', district: 'রাঙ্গামাটি', division: 'চট্টগ্রাম', category: 'hill', lat: 23.3819, lng: 92.2939, rating: 4.9, cover: 'https://images.weserv.nl/?url=images.unsplash.com/photo-1464822759023-fed622ff2c3b&w=800', desc: 'মেঘের দেশ, পাহাড়ের রানি।' },
  { id: 'nilgiri', name: 'নীলগিরি', district: 'বান্দরবান', division: 'চট্টগ্রাম', category: 'hill', lat: 21.9162, lng: 92.3323, rating: 4.8, cover: 'https://images.weserv.nl/?url=images.unsplash.com/photo-1506905925346-21bda4d32df4&w=800', desc: 'মেঘ ও পাহাড়ের অপূর্ব মিলন।' },
  { id: 'keokradong', name: 'কেওক্রাডং', district: 'বান্দরবান', division: 'চট্টগ্রাম', category: 'hill', lat: 21.9405, lng: 92.5122, rating: 4.7, cover: 'https://images.weserv.nl/?url=images.unsplash.com/photo-1439853949127-fa647821eba0&w=800', desc: 'বাংলাদেশের দ্বিতীয় সর্বোচ্চ পাহাড়।' },

  // Sea Beach
  { id: 'cox-bazar', name: "কক্সবাজার সমুদ্র সৈকত", district: 'কক্সবাজার', division: 'চট্টগ্রাম', category: 'beach', lat: 21.4272, lng: 92.0058, rating: 4.9, cover: 'https://images.weserv.nl/?url=images.unsplash.com/photo-1507525428034-b723cf961d3e&w=800', desc: 'বিশ্বের দীর্ঘতম সমুদ্র সৈকত।' },
  { id: 'kuakata', name: 'কুয়াকাটা', district: 'পটুয়াখালী', division: 'বরিশাল', category: 'beach', lat: 21.8167, lng: 90.1167, rating: 4.6, cover: 'https://images.weserv.nl/?url=images.unsplash.com/photo-1507525428034-b723cf961d3e&w=800', desc: 'সূর্যোদয় ও সূর্যাস্তের সৈকত।' },
  { id: 'saint-martin', name: 'সেন্ট মার্টিন', district: 'কক্সবাজার', division: 'চট্টগ্রাম', category: 'beach', lat: 20.6261, lng: 92.3227, rating: 4.8, cover: 'https://images.weserv.nl/?url=images.unsplash.com/photo-1507525428034-b723cf961d3e&w=800', desc: 'নীল পানির প্রবাল দ্বীপ।' },

  // Waterfalls
  { id: 'madhabkunda', name: 'মাধবকুণ্ড', district: 'মৌলভীবাজার', division: 'সিলেট', category: 'waterfall', lat: 24.4833, lng: 91.7833, rating: 4.5, cover: 'https://images.weserv.nl/?url=images.unsplash.com/photo-1432405972618-c60b0225b8f9&w=800', desc: 'সিলেটের বিখ্যাত ঝর্ণা।' },
  { id: 'risang', name: 'রিসাং ঝর্ণা', district: 'খাগড়াছড়ি', division: 'চট্টগ্রাম', category: 'waterfall', lat: 23.1193, lng: 91.9847, rating: 4.4, cover: 'https://images.weserv.nl/?url=images.unsplash.com/photo-1432405972618-c60b0225b8f9&w=800', desc: 'টিলার ওপর থেকে ঝরে পড়া জলধারা।' },

  // Religious
  { id: 'sonargaon', name: 'সোনারগাঁও', district: 'নারায়ণগঞ্জ', division: 'ঢাকা', category: 'religious', lat: 23.6231, lng: 90.5994, rating: 4.4, cover: 'https://images.weserv.nl/?url=images.unsplash.com/photo-1519681393784-d120267933ba&w=800', desc: 'প্রাচীন বাংলার রাজধানী।' },
  { id: 'shahjalal-mazar', name: 'শাহজালাল মাজার', district: 'সিলেট', division: 'সিলেট', category: 'religious', lat: 24.9004, lng: 91.8769, rating: 4.7, cover: 'https://images.weserv.nl/?url=images.unsplash.com/photo-1592861332053-7eb5c88a1568&w=800', desc: 'সিলেটের আধ্যাত্মিক কেন্দ্র।' },

  // Adventure
  { id: 'ratargul', name: 'রাতারগুল', district: 'সিলেট', division: 'সিলেট', category: 'adventure', lat: 25.0797, lng: 91.7423, rating: 4.8, cover: 'https://images.weserv.nl/?url=images.unsplash.com/photo-1441974231531-c6227db76b6e&w=800', desc: 'সোয়াম্প ফরেস্ট, নৌকায় ঘোরা যায়।' },
  { id: 'sundarban', name: 'সুন্দরবন', district: 'খুলনা', division: 'খুলনা', category: 'adventure', lat: 22.0, lng: 89.5, rating: 4.9, cover: 'https://images.weserv.nl/?url=images.unsplash.com/photo-1441974231531-c6227db76b6e&w=800', desc: 'বিশ্বের বৃহত্তম ম্যানগ্রোভ বন।' },
];

export const spotCategories = [
  { id: 'all', name: 'সব', icon: '🌍' },
  { id: 'hill', name: 'পাহাড়', icon: '⛰️' },
  { id: 'beach', name: 'সমুদ্র সৈকত', icon: '🏖️' },
  { id: 'waterfall', name: 'ঝর্ণা', icon: '💧' },
  { id: 'religious', name: 'ধর্মীয়', icon: '🕌' },
  { id: 'adventure', name: 'অ্যাডভেঞ্চার', icon: '🏕️' },
];