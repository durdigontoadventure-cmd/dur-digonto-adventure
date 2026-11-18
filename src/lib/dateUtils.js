import { formatDistanceToNow, format } from 'date-fns';

export const timeAgo = (date) => {
  if (!date) return '';
  const d = date.toDate ? date.toDate() : new Date(date);
  return formatDistanceToNow(d, { addSuffix: true });
};

export const formatDate = (date, fmt = 'dd MMM yyyy') => {
  if (!date) return '';
  const d = date.toDate ? date.toDate() : new Date(date);
  return format(d, fmt);
};

const bnMonths = [
  'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
  'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর',
];

export const formatBnDate = (date) => {
  const d = date?.toDate ? date.toDate() : new Date(date);
  return `${d.getDate()} ${bnMonths[d.getMonth()]} ${d.getFullYear()}`;
};