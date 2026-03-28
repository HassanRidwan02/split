import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Trash2, Users, Wallet, Receipt, CreditCard, ChevronRight, Sparkles, TrendingUp, History } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const SplitAm = () => {
  const [participants, setParticipants] = useState(() => {
    const saved = localStorage.getItem('splitam_participants');
    return saved ? JSON.parse(saved) : [];
  });
  const [expenses, setExpenses] = useState(() => {
    const saved = localStorage.getItem('splitam_expenses');
    return saved ? JSON.parse(saved) : [];
  });

  const [newName, setNewName] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [paidBy, setPaidBy] = useState('');
  const [splitWith, setSplitWith] = useState([]);
  
  const [currentItems, setCurrentItems] = useState([]);
  const [itemName, setItemName] = useState('');
  const [itemAmount, setItemAmount] = useState('');

  useEffect(() => {
    localStorage.setItem('splitam_participants', JSON.stringify(participants));
    localStorage.setItem('splitam_expenses', JSON.stringify(expenses));
  }, [participants, expenses]);

  useEffect(() => {
    setSplitWith(participants.map(p => p.id));
  }, [participants.length]);

  const addParticipant = (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const newParticipant = {
      id: crypto.randomUUID(),
      name: newName.trim(),
    };
    setParticipants([...participants, newParticipant]);
    setNewName('');
  };

  const removeParticipant = (id) => {
    setParticipants(participants.filter(p => p.id !== id));
    setExpenses(expenses.filter(e => e.paidBy !== id && !e.splitWith?.includes(id)));
  };

  const addItem = (e) => {
    e.preventDefault();
    if (!itemName?.trim() || !itemAmount) return;
    setCurrentItems([...currentItems, { 
      id: crypto.randomUUID(), 
      name: itemName.trim(), 
      amount: parseFloat(itemAmount) 
    }]);
    setItemName('');
    setItemAmount('');
  };

  const removeItem = (id) => {
    setCurrentItems(currentItems.filter(item => item.id !== id));
  };

  const addExpense = (e) => {
    e.preventDefault();
    const finalAmount = currentItems.reduce((acc, curr) => acc + curr.amount, 0);
    if (!paidBy || !description.trim() || splitWith.length === 0 || currentItems.length === 0) return;
    const newExpense = {
      id: crypto.randomUUID(),
      amount: finalAmount,
      items: [...currentItems],
      paidBy,
      splitWith: [...splitWith],
      description: description.trim(),
      timestamp: Date.now(),
    };
    setExpenses([newExpense, ...expenses]);
    setDescription('');
    setPaidBy('');
    setCurrentItems([]);
    setSplitWith(participants.map(p => p.id));
  };

  const removeExpense = (id) => {
    setExpenses(expenses.filter(e => e.id !== id));
  };

  const clearAll = () => {
    if (window.confirm("Clear all data?")) {
      setParticipants([]);
      setExpenses([]);
      localStorage.removeItem('splitam_participants');
      localStorage.removeItem('splitam_expenses');
    }
  };

  const toggleSplitWith = (id) => {
    if (splitWith.includes(id)) {
      setSplitWith(splitWith.filter(item => item !== id));
    } else {
      setSplitWith([...splitWith, id]);
    }
  };

  const balances = useMemo(() => {
    if (participants.length <= 1) return [];
    
    const totals = participants.reduce((acc, p) => ({ ...acc, [p.id]: 0 }), {});
    
    expenses.forEach(exp => {
      const currentSplitWith = exp.splitWith || participants.map(p => p.id);
      const share = exp.amount / (currentSplitWith.length || participants.length || 1);
      // Payer gets credit
      if (totals[exp.paidBy] !== undefined) {
        totals[exp.paidBy] += exp.amount;
      }
      // Everyone in splitWith owes their share
      currentSplitWith.forEach(pid => {
        if (totals[pid] !== undefined) {
          totals[pid] -= share;
        }
      });
    });

    const netBalances = participants.map(p => ({
      id: p.id,
      name: p.name,
      net: totals[p.id]
    }));

    const debtors = netBalances.filter(b => b.net < -0.01).sort((a, b) => a.net - b.net);
    const creditors = netBalances.filter(b => b.net > 0.01).sort((a, b) => b.net - a.net);

    const transactions = [];
    let i = 0, j = 0;

    const d = debtors.map(x => ({ ...x }));
    const c = creditors.map(x => ({ ...x }));

    while (i < d.length && j < c.length) {
      const amount = Math.min(-d[i].net, c[j].net);
      transactions.push({
        from: d[i].name,
        to: c[j].name,
        amount: amount.toFixed(2),
      });
      d[i].net += amount;
      c[j].net -= amount;
      if (Math.abs(d[i].net) < 0.01) i++;
      if (Math.abs(c[j].net) < 0.01) j++;
    }

    return transactions;
  }, [participants, expenses]);

  const totalAmount = expenses.reduce((acc, curr) => acc + curr.amount, 0);

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <div className="min-h-screen pb-20 selection:bg-purple-500/30">
      <div className="max-w-6xl mx-auto px-6 pt-12">
        {/* App Header */}
        <motion.header 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center mb-16 space-y-4 relative"
        >
          <div className="absolute top-0 right-0">
             <button 
               onClick={clearAll}
               className="p-3 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded-2xl border border-red-500/20 transition-all text-xs font-bold uppercase tracking-wider"
             >
               Clear Pool
             </button>
          </div>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 mb-2">
            <Sparkles className="w-4 h-4 text-purple-400" />
            <span className="text-xs font-bold uppercase tracking-widest text-white/60">Final Version 1.0</span>
          </div>
          <h1 className="text-7xl font-black glow-text tracking-tighter italic">
            Split<span className="text-purple-500">Am</span>
          </h1>
          <p className="text-slate-400 text-lg font-medium max-w-md mx-auto">
            The most beautiful way to split bills with your favorite people.
          </p>
        </motion.header>

        <motion.div 
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
        >
          {/* Main Controls - Left */}
          <div className="lg:col-span-4 space-y-8">
            <motion.section variants={itemVariants} className="glass-card p-8">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-purple-500/20 rounded-lg">
                    <Users className="w-5 h-5 text-purple-400" />
                  </div>
                  <h2 className="text-xl font-bold">People</h2>
                </div>
                <span className="text-xs font-bold text-white/40">{participants.length} total</span>
              </div>
              
              <form onSubmit={addParticipant} className="relative group mb-6">
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Invite someone..."
                  className="glass-input pr-16"
                />
                <button type="submit" className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-purple-500 hover:bg-purple-600 rounded-xl transition-all shadow-lg active:scale-90">
                  <Plus className="w-5 h-5" />
                </button>
              </form>

              <div className="flex flex-wrap gap-3">
                <AnimatePresence>
                  {participants.map((p) => (
                    <motion.div
                      key={p.id}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      className="badge group"
                    >
                      {p.name}
                      <button 
                        onClick={() => removeParticipant(p.id)}
                        className="text-white/20 hover:text-red-400 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </motion.div>
                  ))}
                  {participants.length === 0 && (
                    <p className="text-xs text-white/20 italic">No one here yet...</p>
                  )}
                </AnimatePresence>
              </div>
            </motion.section>

            <motion.section variants={itemVariants} className="glass-card p-8">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-blue-500/20 rounded-lg">
                  <CreditCard className="w-5 h-5 text-blue-400" />
                </div>
                <h2 className="text-xl font-bold">New Pool Purchase</h2>
              </div>
              
              <form onSubmit={addExpense} className="space-y-6">
                <div className="space-y-1.5">
                  <label className="text-[10px] uppercase font-black text-white/30 ml-1">Context</label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Weekly groceries..."
                    className="glass-input"
                  />
                </div>

                {/* Multi-item Section */}
                <div className="space-y-4 p-4 bg-white/[0.02] border border-white/5 rounded-2xl">
                   <p className="text-[10px] uppercase font-black text-white/30 ml-1">Itemized List</p>
                   <div className="space-y-2">
                      {currentItems.map(item => (
                        <div key={item.id} className="flex items-center justify-between text-sm px-3 py-2 bg-white/5 rounded-xl">
                           <span className="font-bold">{item.name}</span>
                           <div className="flex items-center gap-3">
                              <span className="font-black">₦{item.amount}</span>
                              <button type="button" onClick={() => removeItem(item.id)} className="text-white/20 hover:text-red-400">
                                 <Trash2 className="w-3.5 h-3.5" />
                              </button>
                           </div>
                        </div>
                      ))}
                   </div>
                   <div className="flex gap-2">
                      <input 
                        type="text" 
                        value={itemName} 
                        onChange={e => setItemName(e.target.value)} 
                        placeholder="Item..." 
                        className="glass-input text-xs py-2 h-10" 
                      />
                      <input 
                        type="number" 
                        value={itemAmount} 
                        onChange={e => setItemAmount(e.target.value)} 
                        placeholder="Price" 
                        className="glass-input text-xs py-2 h-10 w-24" 
                      />
                      <button 
                        type="button" 
                        onClick={addItem}
                        className="p-2 bg-indigo-500/20 hover:bg-indigo-500/40 border border-indigo-500/40 rounded-xl"
                      >
                         <Plus className="w-5 h-5" />
                      </button>
                   </div>
                   <div className="pt-2 border-t border-white/5 flex justify-between items-center px-1">
                      <span className="text-xs text-white/30 font-bold uppercase">Subtotal</span>
                      <span className="text-xl font-black tabular-nums">₦{currentItems.reduce((acc, curr) => acc + curr.amount, 0)}</span>
                   </div>
                </div>
                
                <div className="grid grid-cols-1 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] uppercase font-black text-white/30 ml-1">Paid By</label>
                    <select
                      value={paidBy}
                      onChange={(e) => setPaidBy(e.target.value)}
                      className="glass-input bg-indigo-950/40 text-sm"
                    >
                      <option value="">Select...</option>
                      {participants.map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-3">
                   <label className="text-[10px] uppercase font-black text-white/30 ml-1">Split With</label>
                   <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto pr-2 custom-scrollbar">
                      {participants.map(p => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => toggleSplitWith(p.id)}
                          className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all ${
                            splitWith.includes(p.id) 
                            ? 'bg-purple-500 border-purple-400 text-white shadow-lg shadow-purple-500/30' 
                            : 'bg-white/5 border-white/10 text-white/40 hover:bg-white/10'
                          }`}
                        >
                          {p.name}
                        </button>
                      ))}
                   </div>
                </div>

                <button 
                  type="submit" 
                  disabled={!participants.length || !description || currentItems.length === 0 || splitWith.length === 0}
                  className="w-full glass-button bg-gradient-to-r from-purple-600/40 to-blue-600/40 border-none hover:from-purple-500/60 hover:to-blue-500/60 shadow-lg shadow-purple-500/10"
                >
                  Confirm Split
                </button>
              </form>
            </motion.section>
          </div>

          {/* Settlement & Results - Center */}
          <div className="lg:col-span-5 space-y-8">
            <motion.section variants={itemVariants} className="glass-card p-10 relative overflow-hidden group">
              <div className="absolute -top-24 -right-24 w-64 h-64 bg-purple-500/10 blur-[100px] rounded-full group-hover:bg-purple-500/20 transition-all duration-700" />
              
              <div className="relative z-10 space-y-2 text-center">
                <p className="text-sm font-black uppercase tracking-[0.3em] text-white/20">Pool Total</p>
                <div className="flex items-center justify-center gap-3">
                  <span className="text-2xl font-light text-slate-500">₦</span>
                  <span className="text-7xl font-black tracking-tighter tabular-nums">
                    {totalAmount.toLocaleString(undefined, { minimumFractionDigits: 0 })}
                  </span>
                </div>
                <div className="flex items-center justify-center gap-6 pt-4">
                   <div className="flex flex-col items-center">
                    <span className="text-[10px] font-black uppercase text-white/20">Active Users</span>
                    <span className="text-xl font-bold">{participants.length}</span>
                  </div>
                  <div className="w-px h-8 bg-white/5" />
                  <div className="flex flex-col items-center">
                    <span className="text-[10px] font-black uppercase text-white/20">Avg Share</span>
                    <span className="text-xl font-bold">₦{participants.length ? (totalAmount / participants.length).toFixed(0) : 0}</span>
                  </div>
                </div>
              </div>
            </motion.section>

            <motion.section variants={itemVariants} className="glass-card p-8">
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-green-500/20 rounded-lg">
                    <Wallet className="w-5 h-5 text-green-400" />
                  </div>
                  <h2 className="text-xl font-bold">Settlements</h2>
                </div>
                <div className="px-3 py-1 bg-green-500/10 border border-green-500/20 rounded-full">
                   <span className="text-[10px] font-black text-green-400 uppercase tracking-wider">Optimized Flow</span>
                </div>
              </div>

              <div className="space-y-4">
                {balances.length === 0 ? (
                  <div className="py-12 flex flex-col items-center text-white/10">
                    <Sparkles className="w-12 h-12 mb-3" />
                    <p className="text-sm font-medium tracking-wide">All settled up. Clean slate.</p>
                  </div>
                ) : (
                  balances.map((b, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ scale: 0.95, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ delay: idx * 0.1 }}
                      className="group flex items-center justify-between p-5 bg-white/[0.02] hover:bg-white/[0.04] rounded-[1.5rem] border border-white/5 transition-all"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center font-bold text-red-400 border border-red-500/20">
                          {b.from[0]}
                        </div>
                        <ChevronRight className="w-4 h-4 text-white/10" />
                        <div className="w-10 h-10 rounded-full bg-green-500/10 flex items-center justify-center font-bold text-green-400 border border-green-500/20">
                          {b.to[0]}
                        </div>
                        <div className="ml-2">
                           <p className="text-xs text-white/30 font-black uppercase tracking-wider">Transaction</p>
                           <p className="font-bold text-sm">{b.from} owes {b.to}</p>
                        </div>
                      </div>
                      <span className="text-2xl font-black tabular-nums">₦{b.amount}</span>
                    </motion.div>
                  ))
                )}
              </div>
            </motion.section>
          </div>

          {/* History - Right */}
          <div className="lg:col-span-3">
            <motion.section variants={itemVariants} className="glass-card p-6 h-[760px] flex flex-col">
              <div className="flex items-center gap-3 mb-8 px-2">
                <div className="p-2 bg-orange-500/20 rounded-lg">
                  <History className="w-5 h-5 text-orange-400" />
                </div>
                <h2 className="text-xl font-bold">Activity</h2>
              </div>
              
              <div className="flex-1 overflow-y-auto pr-2 space-y-4 custom-scrollbar">
                {expenses.length === 0 && (
                  <div className="h-full flex flex-col items-center justify-center text-white/10 space-y-4">
                    <div className="w-16 h-16 rounded-full border-2 border-dashed border-white/10" />
                    <p className="text-xs font-black uppercase tracking-widest text-center">Awaiting data...</p>
                  </div>
                )}
                <AnimatePresence>
                  {expenses.map((exp) => (
                    <motion.div 
                      key={exp.id}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className="p-5 bg-white/[0.02] border border-white/5 rounded-2xl hover:border-white/10 transition-colors relative group"
                    >
                      <button 
                        onClick={() => removeExpense(exp.id)}
                        className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 p-1.5 hover:bg-red-500/20 rounded-lg text-white/20 hover:text-red-400 transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <div className="space-y-3">
                        <div className="flex justify-between items-start">
                          <p className="text-sm font-bold text-white/80 line-clamp-1">{exp.description}</p>
                          <p className="text-lg font-black text-white ml-2">₦{exp.amount}</p>
                        </div>
                        <div className="flex items-center justify-between">
                           <div className="flex items-center gap-2">
                              <div className="w-5 h-5 rounded-full bg-purple-500/30 flex items-center justify-center text-[10px] font-bold">
                                {participants.find(p => p.id === exp.paidBy)?.name[0] || '?'}
                              </div>
                              <span className="text-[10px] font-black uppercase text-white/40">
                                {participants.find(p => p.id === exp.paidBy)?.name || 'Guest'}
                              </span>
                           </div>
                           <span className="text-[9px] font-medium text-white/20">
                              {new Date(exp.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                           </span>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </motion.section>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default SplitAm;
