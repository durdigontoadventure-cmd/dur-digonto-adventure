import { useState } from 'react';
import { ArrowLeft, Plus, Users, Wallet, Calculator, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

export default function TripSplitter() {
  const navigate = useNavigate();
  const [people, setPeople] = useState(['Mamun', 'Rahim', 'Karim']); // ডিফল্ট নাম
  const [newPerson, setNewPerson] = useState('');
  
  const [expenses, setExpenses] = useState([
    { id: 1, payer: 'Mamun', amount: 1500, desc: 'হোটেল বুকিং' },
    { id: 2, payer: 'Rahim', amount: 600, desc: 'খাবার' }
  ]);
  const [newExpense, setNewExpense] = useState({ payer: '', amount: '', desc: '' });

  const addPerson = () => {
    if (!newPerson.trim()) return;
    if (people.includes(newPerson.trim())) return toast.error('এই নাম আগেই আছে!');
    setPeople([...people, newPerson.trim()]);
    setNewPerson('');
    toast.success('সদস্য যোগ হয়েছে');
  };

  const removePerson = (name) => {
    setPeople(people.filter(p => p !== name));
    setExpenses(expenses.filter(e => e.payer !== name));
  };

  const addExpense = (e) => {
    e.preventDefault();
    if (!newExpense.payer || !newExpense.amount) return toast.error('সব ঘর পূরণ করুন');
    
    setExpenses([
      ...expenses, 
      { 
        id: Date.now(), 
        payer: newExpense.payer, 
        amount: Number(newExpense.amount), 
        desc: newExpense.desc || 'খরচ' 
      }
    ]);
    setNewExpense({ payer: '', amount: '', desc: '' });
    toast.success('খরচ যোগ হয়েছে');
  };

  // ✅ হিসাব লজিক
  const totalAmount = expenses.reduce((sum, exp) => sum + exp.amount, 0);
  const perPerson = totalAmount / (people.length || 1);

  const balances = people.map(person => {
    const paid = expenses.filter(e => e.payer === person).reduce((sum, e) => sum + e.amount, 0);
    return { name: person, paid, balance: paid - perPerson };
  });

  return (
    <div className="max-w-3xl mx-auto p-4 pt-20 pb-24 space-y-6">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-brand-stone hover:text-brand-green">
        <ArrowLeft size={16} /> ফিরে যান
      </button>

      <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-800">
        <h1 className="text-2xl font-bold text-brand-charcoal dark:text-white flex items-center gap-2 mb-6">
          <Calculator className="text-brand-green" size={28} /> Trip Expense Splitter
        </h1>

        {/* Members Section */}
        <div className="mb-8">
          <h2 className="font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-3">
            <Users size={18} className="text-brand-orange"/> গ্রুপ সদস্য ({people.length})
          </h2>
          <div className="flex flex-wrap gap-2 mb-3">
            {people.map(p => (
              <span key={p} className="bg-gray-100 dark:bg-gray-800 text-brand-charcoal dark:text-gray-200 px-3 py-1.5 rounded-full text-sm font-semibold flex items-center gap-2">
                {p}
                <button onClick={() => removePerson(p)} className="text-red-500 hover:text-red-700"><Trash2 size={12}/></button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <input 
              type="text" 
              placeholder="নতুন সদস্যের নাম..." 
              value={newPerson} 
              onChange={e => setNewPerson(e.target.value)}
              className="input flex-1" 
            />
            <button onClick={addPerson} className="bg-brand-green text-white px-4 rounded-xl font-bold"><Plus size={20}/></button>
          </div>
        </div>

        {/* Add Expense Section */}
        <div className="mb-8 bg-gray-50 dark:bg-gray-800/50 p-4 rounded-xl">
          <h2 className="font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-3">
            <Wallet size={18} className="text-blue-500"/> নতুন খরচ যোগ করুন
          </h2>
          <form onSubmit={addExpense} className="flex flex-col md:flex-row gap-3">
            <select 
              value={newExpense.payer} 
              onChange={e => setNewExpense({...newExpense, payer: e.target.value})}
              className="input md:w-1/3 bg-white dark:bg-gray-900"
            >
              <option value="">কে টাকা দিয়েছে?</option>
              {people.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
            <input 
              type="number" 
              placeholder="কত টাকা?" 
              value={newExpense.amount} 
              onChange={e => setNewExpense({...newExpense, amount: e.target.value})}
              className="input md:w-1/4 bg-white dark:bg-gray-900" 
            />
            <input 
              type="text" 
              placeholder="কিসের জন্য? (যেমন: বাস ভাড়া)" 
              value={newExpense.desc} 
              onChange={e => setNewExpense({...newExpense, desc: e.target.value})}
              className="input flex-1 bg-white dark:bg-gray-900" 
            />
            <button type="submit" className="bg-brand-orange text-white px-4 py-2 rounded-xl font-bold">যোগ করুন</button>
          </form>
        </div>

        {/* Expenses List */}
        <div className="mb-8">
          <h2 className="font-bold text-gray-800 dark:text-white mb-3">সব খরচের তালিকা</h2>
          <div className="space-y-2">
            {expenses.map(exp => (
              <div key={exp.id} className="flex justify-between items-center p-3 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl">
                <div>
                  <p className="font-semibold text-sm text-brand-charcoal dark:text-white">{exp.desc}</p>
                  <p className="text-xs text-brand-stone">দিয়েছে: {exp.payer}</p>
                </div>
                <p className="font-bold text-brand-green">৳ {exp.amount}</p>
              </div>
            ))}
            {expenses.length === 0 && <p className="text-sm text-gray-500">কোনো খরচ এখনো যোগ করা হয়নি।</p>}
          </div>
        </div>

        {/* Final Calculation */}
        <div className="bg-brand-green/10 border border-brand-green/30 rounded-2xl p-5">
          <h2 className="font-bold text-brand-green mb-4">চূড়ান্ত হিসাব</h2>
          <div className="flex justify-between text-sm mb-4 pb-4 border-b border-brand-green/20">
            <span className="font-semibold text-gray-700 dark:text-gray-300">মোট খরচ: <b>৳ {totalAmount}</b></span>
            <span className="font-semibold text-gray-700 dark:text-gray-300">প্রতি জন: <b>৳ {perPerson.toFixed(2)}</b></span>
          </div>
          
          <div className="space-y-3">
            {balances.map(b => (
              <div key={b.name} className="flex justify-between items-center">
                <span className="font-semibold text-brand-charcoal dark:text-white">{b.name}</span>
                {b.balance > 0 ? (
                  <span className="text-green-600 font-bold text-sm bg-green-100 px-2 py-1 rounded">পাবে ৳ {Math.abs(b.balance).toFixed(2)}</span>
                ) : b.balance < 0 ? (
                  <span className="text-red-600 font-bold text-sm bg-red-100 px-2 py-1 rounded">দেবে ৳ {Math.abs(b.balance).toFixed(2)}</span>
                ) : (
                  <span className="text-gray-500 font-bold text-sm bg-gray-100 px-2 py-1 rounded">সমান (৳ 0)</span>
                )}
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}