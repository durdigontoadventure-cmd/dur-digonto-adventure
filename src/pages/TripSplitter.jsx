import { useState } from 'react';
import { 
  ArrowLeft, Plus, Users, Wallet, Calculator, Trash2, Edit2, 
  Check, X, AlertCircle, ArrowRight, Receipt, Utensils, Car, 
  Bed, Ticket, ShoppingBag, MapPin, HandCoins
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

// ✅ Expense Categories
const CATEGORIES = [
  { id: 'food', name: 'খাবার', icon: 'Utensils', color: 'text-orange-500' },
  { id: 'transport', name: 'যাতায়াত', icon: 'Car', color: 'text-blue-500' },
  { id: 'hotel', name: 'হোটেল', icon: 'Bed', color: 'text-purple-500' },
  { id: 'ticket', name: 'টিকেট', icon: 'Ticket', color: 'text-green-500' },
  { id: 'shopping', name: 'শপিং', icon: 'ShoppingBag', color: 'text-pink-500' },
  { id: 'other', name: 'অন্যান্য', icon: 'Receipt', color: 'text-gray-500' },
];

export default function TripSplitter() {
  const navigate = useNavigate();
  
  // ✅ State
  const [people, setPeople] = useState(['Mamun', 'Rahim', 'Karim']);
  const [newPerson, setNewPerson] = useState('');
  const [expenses, setExpenses] = useState([
    { id: 1, payer: 'Mamun', amount: 1500, desc: 'হোটেল বুকিং', category: 'hotel' },
    { id: 2, payer: 'Rahim', amount: 600, desc: 'খাবার', category: 'food' }
  ]);
  const [newExpense, setNewExpense] = useState({ payer: '', amount: '', desc: '', category: 'other' });
  const [editingExpense, setEditingExpense] = useState(null);

  // ✅ Member Management with Validation
  const addPerson = () => {
    const normalizedName = newPerson.trim().toLowerCase();
    if (!normalizedName) return;
    
    const exists = people.some(p => p.trim().toLowerCase() === normalizedName);
    if (exists) return toast.error('এই নাম আগেই আছে!');
    
    setPeople([...people, newPerson.trim()]);
    setNewPerson('');
    toast.success('সদস্য যোগ হয়েছে');
  };

  // ✅ Member Remove (Expense থাকলে বাধা দেওয়া)
  const removePerson = (name) => {
    const hasExpenses = expenses.some(e => e.payer === name);
    if (hasExpenses) {
      return toast.error('এই সদস্যের খরচ আছে! আগে খরচগুলো ডিলিট বা ট্রান্সফার করুন।');
    }
    
    if (!window.confirm(`${name} কে গ্রুপ থেকে বাদ দিতে চান?`)) return;
    
    setPeople(people.filter(p => p !== name));
    toast.success('সদস্য বাদ দেওয়া হয়েছে');
  };

  // ✅ Expense Add with Validation
  const addExpense = (e) => {
    e.preventDefault();
    const amount = Number(newExpense.amount);
    
    if (!newExpense.payer) return toast.error('টাকা প্রদানকারী নির্বাচন করুন');
    if (!people.includes(newExpense.payer)) return toast.error('সঠিক সদস্য নির্বাচন করুন');
    if (!Number.isFinite(amount) || amount <= 0) return toast.error('সঠিক খরচের পরিমাণ লিখুন (০ এর বেশি)');
    
    if (editingExpense) {
      setExpenses(expenses.map(exp => 
        exp.id === editingExpense ? {
          ...exp,
          payer: newExpense.payer,
          amount,
          desc: newExpense.desc.trim() || 'সাধারণ খরচ',
          category: newExpense.category
        } : exp
      ));
      setEditingExpense(null);
      toast.success('খরচ আপডেট হয়েছে');
    } else {
      setExpenses([
        ...expenses,
        {
          id: Date.now(),
          payer: newExpense.payer,
          amount,
          desc: newExpense.desc.trim() || 'সাধারণ খরচ',
          category: newExpense.category
        }
      ]);
      toast.success('খরচ যোগ হয়েছে');
    }
    
    setNewExpense({ payer: '', amount: '', desc: '', category: 'other' });
  };

  // ✅ Expense Edit
  const editExpense = (exp) => {
    setEditingExpense(exp.id);
    setNewExpense({
      payer: exp.payer,
      amount: exp.amount.toString(),
      desc: exp.desc,
      category: exp.category || 'other'
    });
  };

  // ✅ Expense Delete
  const deleteExpense = (id) => {
    if (!window.confirm('এই খরচটি ডিলিট করতে চান?')) return;
    setExpenses(expenses.filter(exp => exp.id !== id));
    toast.success('খরচ ডিলিট হয়েছে');
  };

  // ✅ Calculations
  const totalAmount = expenses.reduce((sum, exp) => sum + exp.amount, 0);
  const perPerson = people.length > 0 ? totalAmount / people.length : 0;

  // ✅ Balances
  const balances = people.map(person => {
    const paid = expenses.filter(e => e.payer === person).reduce((sum, e) => sum + e.amount, 0);
    return { name: person, paid, balance: paid - perPerson };
  });

  // ✅ Settlement Algorithm (কে কাকে কত দেবে)
  const getSettlements = () => {
    const debtors = balances.filter(b => b.balance < -0.01).map(b => ({ name: b.name, amount: Math.abs(b.balance) }));
    const creditors = balances.filter(b => b.balance > 0.01).map(b => ({ name: b.name, amount: b.balance }));
    
    const settlements = [];
    let i = 0, j = 0;
    
    while (i < debtors.length && j < creditors.length) {
      const debtor = debtors[i];
      const creditor = creditors[j];
      const amount = Math.min(debtor.amount, creditor.amount);
      
      if (amount > 0.01) {
        settlements.push({ from: debtor.name, to: creditor.name, amount });
      }
      
      debtor.amount -= amount;
      creditor.amount -= amount;
      
      if (debtor.amount < 0.01) i++;
      if (creditor.amount < 0.01) j++;
    }
    
    return settlements;
  };

  const settlements = getSettlements();

  // ✅ Category Breakdown
  const categoryBreakdown = CATEGORIES.map(cat => {
    const total = expenses.filter(e => e.category === cat.id).reduce((sum, e) => sum + e.amount, 0);
    return { ...cat, total };
  }).filter(c => c.total > 0);

  // ✅ Category Icon
  const getCategoryIcon = (catId, size = 16) => {
    const cat = CATEGORIES.find(c => c.id === catId) || CATEGORIES[5];
    const IconComponent = {
      'Utensils': Utensils, 'Car': Car, 'Bed': Bed, 
      'Ticket': Ticket, 'ShoppingBag': ShoppingBag, 'Receipt': Receipt
    }[cat.icon] || Receipt;
    
    return <IconComponent size={size} className={cat.color} />;
  };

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
                <button onClick={() => removePerson(p)} className="text-red-500 hover:text-red-700" title="Remove">
                  <Trash2 size={12}/>
                </button>
              </span>
            ))}
            {people.length === 0 && <p className="text-sm text-gray-500">কোনো সদস্য নেই।</p>}
          </div>
          <div className="flex gap-2">
            <input 
              type="text" 
              placeholder="নতুন সদস্যের নাম..." 
              value={newPerson} 
              onChange={e => setNewPerson(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && addPerson()}
              className="input flex-1" 
            />
            <button onClick={addPerson} className="bg-brand-green text-white px-4 rounded-xl font-bold hover:bg-green-700 transition">
              <Plus size={20}/>
            </button>
          </div>
        </div>

        {/* Add/Edit Expense Section */}
        <div className="mb-8 bg-gray-50 dark:bg-gray-800/50 p-4 rounded-xl border border-gray-200 dark:border-gray-700">
          <h2 className="font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-3">
            <Wallet size={18} className="text-blue-500"/> {editingExpense ? 'খরচ এডিট করুন' : 'নতুন খরচ যোগ করুন'}
          </h2>
          <form onSubmit={addExpense} className="flex flex-col md:flex-row gap-3">
            <select 
              value={newExpense.payer} 
              onChange={e => setNewExpense({...newExpense, payer: e.target.value})}
              className="input md:w-1/4 bg-white dark:bg-gray-900"
            >
              <option value="">কে টাকা দিয়েছে?</option>
              {people.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
            <input 
              type="number" 
              min="0.01"
              step="0.01"
              placeholder="কত টাকা?" 
              value={newExpense.amount} 
              onChange={e => setNewExpense({...newExpense, amount: e.target.value})}
              className="input md:w-1/4 bg-white dark:bg-gray-900" 
            />
            <input 
              type="text" 
              maxLength={100}
              placeholder="কিসের জন্য?" 
              value={newExpense.desc} 
              onChange={e => setNewExpense({...newExpense, desc: e.target.value})}
              className="input flex-1 bg-white dark:bg-gray-900" 
            />
            <select
              value={newExpense.category}
              onChange={e => setNewExpense({...newExpense, category: e.target.value})}
              className="input md:w-1/5 bg-white dark:bg-gray-900"
            >
              {CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <div className="flex gap-2">
              <button type="submit" className="bg-brand-orange text-white px-4 py-2 rounded-xl font-bold hover:bg-orange-600 transition flex-1">
                {editingExpense ? 'আপডেট' : 'যোগ করুন'}
              </button>
              {editingExpense && (
                <button 
                  type="button" 
                  onClick={() => { setEditingExpense(null); setNewExpense({ payer: '', amount: '', desc: '', category: 'other' }); }}
                  className="bg-gray-300 text-gray-700 px-3 py-2 rounded-xl font-bold hover:bg-gray-400 transition"
                >
                  <X size={16} />
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Expenses List */}
        <div className="mb-8">
          <h2 className="font-bold text-gray-800 dark:text-white mb-3">সব খরচের তালিকা</h2>
          <div className="space-y-2">
            {expenses.map(exp => (
              <div key={exp.id} className="flex justify-between items-center p-3 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl hover:shadow-sm transition group">
                <div className="flex items-center gap-3 flex-1">
                  <div className="p-2 rounded-full bg-gray-100 dark:bg-gray-800">
                    {getCategoryIcon(exp.category)}
                  </div>
                  <div>
                    <p className="font-semibold text-sm text-brand-charcoal dark:text-white">{exp.desc}</p>
                    <p className="text-xs text-brand-stone">দিয়েছে: {exp.payer}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <p className="font-bold text-brand-green">৳ {exp.amount.toLocaleString('bn-BD')}</p>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition">
                    <button onClick={() => editExpense(exp)} className="p-1.5 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg" title="Edit">
                      <Edit2 size={14} />
                    </button>
                    <button onClick={() => deleteExpense(exp.id)} className="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg" title="Delete">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {expenses.length === 0 && <p className="text-sm text-gray-500 text-center py-4">কোনো খরচ এখনো যোগ করা হয়নি।</p>}
          </div>
        </div>

        {/* Category Breakdown */}
        {categoryBreakdown.length > 0 && (
          <div className="mb-8 bg-white dark:bg-gray-900 rounded-xl p-4 border border-gray-100 dark:border-gray-800">
            <h2 className="font-bold text-gray-800 dark:text-white mb-3 flex items-center gap-2">
              <Receipt size={18} className="text-brand-orange" /> ক্যাটাগরি অনুযায়ী খরচ
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {categoryBreakdown.map(cat => (
                <div key={cat.id} className="p-3 bg-gray-50 dark:bg-gray-800 rounded-xl">
                  <div className="flex items-center gap-2 mb-1">
                    {getCategoryIcon(cat.id, 14)}
                    <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">{cat.name}</span>
                  </div>
                  <p className="font-bold text-brand-green text-sm">৳ {cat.total.toLocaleString('bn-BD')}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Final Calculation */}
        <div className="bg-brand-green/10 border border-brand-green/30 rounded-2xl p-5">
          <h2 className="font-bold text-brand-green mb-4 flex items-center gap-2">
            <HandCoins size={20} /> চূড়ান্ত হিসাব
          </h2>
          <div className="flex justify-between text-sm mb-4 pb-4 border-b border-brand-green/20">
            <span className="font-semibold text-gray-700 dark:text-gray-300">মোট খরচ: <b>৳ {totalAmount.toLocaleString('bn-BD')}</b></span>
            <span className="font-semibold text-gray-700 dark:text-gray-300">প্রতি জন: <b>৳ {perPerson.toFixed(2)}</b></span>
          </div>
          
          <div className="space-y-3 mb-6">
            {balances.map(b => (
              <div key={b.name} className="flex justify-between items-center p-2 rounded-lg hover:bg-white/50 dark:hover:bg-gray-800/50 transition">
                <span className="font-semibold text-brand-charcoal dark:text-white">{b.name}</span>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-gray-500">দিয়েছে: ৳ {b.paid.toLocaleString('bn-BD')}</span>
                  {b.balance > 0.01 ? (
                    <span className="text-green-600 font-bold text-sm bg-green-100 dark:bg-green-900/30 px-2 py-1 rounded">পাবে ৳ {Math.abs(b.balance).toFixed(2)}</span>
                  ) : b.balance < -0.01 ? (
                    <span className="text-red-600 font-bold text-sm bg-red-100 dark:bg-red-900/30 px-2 py-1 rounded">দেবে ৳ {Math.abs(b.balance).toFixed(2)}</span>
                  ) : (
                    <span className="text-gray-500 font-bold text-sm bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">সমান (৳ 0)</span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* ✅ Settlement Section */}
          {settlements.length > 0 && (
            <div className="border-t border-brand-green/20 pt-4">
              <h3 className="font-bold text-gray-800 dark:text-white mb-3 flex items-center gap-2">
                <ArrowRight size={16} className="text-brand-green" /> কে কাকে টাকা দেবে
              </h3>
              <div className="space-y-2">
                {settlements.map((s, i) => (
                  <div key={i} className="flex items-center justify-between p-3 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-red-600 dark:text-red-400">{s.from}</span>
                      <ArrowRight size={14} className="text-gray-400" />
                      <span className="font-semibold text-sm text-green-600 dark:text-green-400">{s.to}</span>
                    </div>
                    <span className="font-bold text-brand-green">৳ {s.amount.toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}