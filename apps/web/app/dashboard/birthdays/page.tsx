'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { birthdaysApi } from '@/lib/api/birthdays';
import { contactsApi } from '@/lib/api/contacts';
import { Birthday, Contact } from '@/types';
import { PageHeader } from '@/components/shared/page-header';
import { ConfirmationDialog } from '@/components/shared/confirmation-dialog';
import { useUIStore } from '@/stores/ui-store';
import { 
  Search, 
  Filter, 
  Grid, 
  List, 
  Plus, 
  Edit2, 
  Trash2, 
  Sparkles, 
  Mail, 
  Send, 
  MessageSquare, 
  X,
  Loader2,
  Calendar,
  MoreVertical,
  Check,
  ToggleLeft,
  ToggleRight
} from 'lucide-react';
import { format } from 'date-fns';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';

export default function BirthdaysPage() {
  const queryClient = useQueryClient();
  const { addToast } = useUIStore();
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  
  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [relationshipFilter, setRelationshipFilter] = useState<string>('all');
  const [channelFilter, setChannelFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'days' | 'name'>('days');

  // Modals state
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedBirthday, setSelectedBirthday] = useState<Birthday | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Form states
  const [formContactId, setFormContactId] = useState('');
  const [formBirthDate, setFormBirthDate] = useState('');
  const [formChannel, setFormChannel] = useState<'email' | 'telegram' | 'whatsapp'>('whatsapp');
  const [formIsAutomated, setFormIsAutomated] = useState(false);

  // Queries
  const { data: birthdays = [], isLoading } = useQuery({
    queryKey: ['birthdays'],
    queryFn: birthdaysApi.getUpcomingBirthdays,
  });

  const { data: contacts = [] } = useQuery({
    queryKey: ['contacts'],
    queryFn: contactsApi.getContacts,
  });

  // Mutations
  const addMutation = useMutation({
    mutationFn: birthdaysApi.addBirthday,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['birthdays'] });
      addToast('Birthday reminder created successfully!', 'success');
      resetForm();
    },
    onError: () => addToast('Failed to create birthday reminder.', 'error')
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<Birthday> }) => 
      birthdaysApi.updateBirthday(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['birthdays'] });
      addToast('Birthday preferences updated!', 'success');
      resetForm();
    },
    onError: () => addToast('Failed to update birthday.', 'error')
  });

  const deleteMutation = useMutation({
    mutationFn: birthdaysApi.deleteBirthday,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['birthdays'] });
      addToast('Birthday reminder deleted.', 'success');
      setIsDeleteOpen(false);
      setDeletingId(null);
    },
    onError: () => addToast('Failed to delete birthday.', 'error')
  });

  // Reset form helper
  const resetForm = () => {
    setIsAddOpen(false);
    setIsEditOpen(false);
    setSelectedBirthday(null);
    setFormContactId('');
    setFormBirthDate('');
    setFormChannel('whatsapp');
    setFormIsAutomated(false);
  };

  // Open Edit Modal
  const openEdit = (birthday: Birthday) => {
    setSelectedBirthday(birthday);
    setFormContactId(birthday.contactId);
    setFormBirthDate(birthday.birthDate);
    setFormChannel(birthday.preferredChannel);
    setFormIsAutomated(birthday.isAutomated);
    setIsEditOpen(true);
  };

  // Submit Add
  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formContactId || !formBirthDate) {
      addToast('Please select a contact and birthdate.', 'error');
      return;
    }
    const contact = contacts.find(c => c.id === formContactId);
    if (!contact) return;

    addMutation.mutate({
      contactId: formContactId,
      contactName: contact.name,
      birthDate: formBirthDate,
      preferredChannel: formChannel,
      isAutomated: formIsAutomated,
      status: 'active',
    });
  };

  // Submit Edit
  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBirthday) return;
    
    updateMutation.mutate({
      id: selectedBirthday.id,
      updates: {
        birthDate: formBirthDate,
        preferredChannel: formChannel,
        isAutomated: formIsAutomated,
      }
    });
  };

  // Trigger Autopilot Toggle quickly from card
  const handleToggleAutopilot = (id: string, currentVal: boolean) => {
    updateMutation.mutate({
      id,
      updates: { isAutomated: !currentVal }
    });
  };

  // Confirm delete
  const triggerDelete = (id: string) => {
    setDeletingId(id);
    setIsDeleteOpen(true);
  };

  const getChannelIcon = (channel: Birthday['preferredChannel']) => {
    switch (channel) {
      case 'email': return <Mail className="h-4 w-4" />;
      case 'telegram': return <Send className="h-4 w-4" />;
      case 'whatsapp': return <MessageSquare className="h-4 w-4" />;
    }
  };

  // Filtering logic
  const filteredBirthdays = birthdays
    .filter(b => {
      const matchSearch = b.contactName.toLowerCase().includes(searchQuery.toLowerCase());
      
      // Get contact to match relationship filter
      const contact = contacts.find(c => c.id === b.contactId);
      const matchRelationship = relationshipFilter === 'all' || (contact && contact.relationship === relationshipFilter);
      
      const matchChannel = channelFilter === 'all' || b.preferredChannel === channelFilter;
      
      return matchSearch && matchRelationship && matchChannel;
    })
    .sort((a, b) => {
      if (sortBy === 'name') {
        return a.contactName.localeCompare(b.contactName);
      }
      return a.daysRemaining - b.daysRemaining;
    });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Birthdays"
        description="Configure automated messages, autopilot workflows, and channel delivery preferences."
      >
        <button
          onClick={() => setIsAddOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-650 to-indigo-650 hover:from-violet-550 hover:to-indigo-550 text-xs font-bold text-white px-4 py-2.5 shadow-lg shadow-violet-600/10 transition-all duration-200 active:scale-98 cursor-pointer"
        >
          <Plus className="h-4 w-4" /> Add Birthday
        </button>
      </PageHeader>

      {/* Control bar */}
      <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-3 bg-slate-950/40 p-4 border border-slate-900/60 rounded-2xl">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          {/* Search bar */}
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
            <input
              type="text"
              placeholder="Search birthdays by name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-900/50 border border-slate-850 rounded-xl py-2 pl-9 pr-4 text-xs sm:text-sm text-slate-200 focus:outline-none focus:border-violet-500/60"
            />
          </div>

          {/* Relationship Filter */}
          <div className="relative">
            <select
              value={relationshipFilter}
              onChange={(e) => setRelationshipFilter(e.target.value)}
              className="bg-slate-900/50 border border-slate-850 rounded-xl py-2 px-3 text-xs sm:text-sm text-slate-350 focus:outline-none cursor-pointer"
            >
              <option value="all">All Relationships</option>
              <option value="friend">Friends</option>
              <option value="family">Family</option>
              <option value="colleague">Colleagues</option>
              <option value="client">Clients</option>
            </select>
          </div>

          {/* Channel Filter */}
          <div className="relative">
            <select
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value)}
              className="bg-slate-900/50 border border-slate-850 rounded-xl py-2 px-3 text-xs sm:text-sm text-slate-350 focus:outline-none cursor-pointer"
            >
              <option value="all">All Channels</option>
              <option value="whatsapp">WhatsApp</option>
              <option value="telegram">Telegram</option>
              <option value="email">Email</option>
            </select>
          </div>
        </div>

        {/* Sort and toggle */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 font-semibold">Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-slate-900/50 border border-slate-850 rounded-xl py-2 px-3 text-xs text-slate-350 focus:outline-none cursor-pointer"
            >
              <option value="days">Days remaining</option>
              <option value="name">Name A-Z</option>
            </select>
          </div>

          <div className="flex bg-slate-900 border border-slate-850 rounded-xl p-1">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${viewMode === 'grid' ? 'bg-slate-800 text-white' : 'text-slate-500'}`}
              title="Grid view"
            >
              <Grid className="h-4 w-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${viewMode === 'list' ? 'bg-slate-800 text-white' : 'text-slate-500'}`}
              title="List view"
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Birthday Listing Container */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="glass-card rounded-2xl h-44 border border-slate-900 animate-pulse" />
          ))}
        </div>
      ) : filteredBirthdays.length === 0 ? (
        <div className="py-12 bg-slate-950/10 rounded-2xl border border-dashed border-slate-900">
          <p className="text-center text-xs sm:text-sm text-slate-500 font-semibold">No birthday reminders match your filter criteria.</p>
        </div>
      ) : viewMode === 'grid' ? (
        /* GRID VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredBirthdays.map((item) => {
            const dateStr = format(new Date(item.birthDate), 'MMMM d');
            const isVeryClose = item.daysRemaining <= 2;
            const contact = contacts.find(c => c.id === item.contactId);
            
            return (
              <div
                key={item.id}
                className="glass-card rounded-2xl p-5 border border-slate-900 bg-slate-950/40 relative overflow-hidden flex flex-col justify-between min-h-[180px] hover:border-slate-800 transition-colors"
              >
                <div>
                  <div className="flex justify-between items-start gap-3">
                    <div className="flex items-center gap-3">
                      <div className={`h-9 w-9 rounded-xl bg-gradient-to-tr ${contact?.avatarColor || 'from-violet-500 to-indigo-500'} flex items-center justify-center font-extrabold text-xs text-white shadow`}>
                        {item.contactName[0]}
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-200 text-sm">{item.contactName}</h4>
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-0.5">{contact?.relationship || 'Friend'}</p>
                      </div>
                    </div>
                    {/* Days Remaining count badge */}
                    <span className={`text-[10px] font-extrabold px-3 py-1 rounded-full border ${
                      isVeryClose
                        ? 'bg-pink-500/10 border-pink-500/25 text-pink-400'
                        : 'bg-violet-500/10 border-violet-500/25 text-violet-400'
                    }`}>
                      {item.daysRemaining === 0 ? 'Today 🎉' : item.daysRemaining === 1 ? 'Tomorrow' : `In ${item.daysRemaining} days`}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-4 bg-slate-900/30 border border-slate-900/50 p-2.5 rounded-xl text-xs font-semibold">
                    <div>
                      <span className="text-[9px] text-slate-500 block uppercase tracking-wider mb-0.5">Birthday</span>
                      <span className="text-slate-350">{dateStr} • {item.age} yrs</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-500 block uppercase tracking-wider mb-0.5">Delivery Channel</span>
                      <span className="text-slate-350 flex items-center gap-1">
                        {getChannelIcon(item.preferredChannel)}
                        {item.preferredChannel.toUpperCase()}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex justify-between items-center border-t border-slate-900/80 pt-3 mt-4">
                  {/* Autopilot toggle button */}
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleToggleAutopilot(item.id, item.isAutomated)}
                      className="text-slate-500 hover:text-slate-300 transition-colors"
                      title="Toggle Autopilot send"
                    >
                      {item.isAutomated ? (
                        <ToggleRight className="h-6 w-6 text-emerald-450" />
                      ) : (
                        <ToggleLeft className="h-6 w-6 text-slate-650" />
                      )}
                    </button>
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">Autopilot</span>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1.5">
                    <Link
                      href={`/dashboard/messages/${item.id}`} // Redirect to customized draft AI editor
                      className="h-7 w-7 rounded-lg bg-slate-900 border border-slate-800 text-violet-400 hover:text-violet-300 flex items-center justify-center shadow-inner"
                      title="AI Message Workspace"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                    </Link>
                    <button
                      onClick={() => openEdit(item)}
                      className="h-7 w-7 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 flex items-center justify-center shadow-inner"
                      title="Edit Preferences"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => triggerDelete(item.id)}
                      className="h-7 w-7 rounded-lg bg-slate-900 border border-slate-850 text-red-500/80 hover:text-red-400 flex items-center justify-center shadow-inner"
                      title="Delete reminder"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* LIST VIEW */
        <div className="glass-card rounded-2xl border border-slate-900 bg-slate-950/40 overflow-hidden">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-900 text-slate-500 font-extrabold uppercase tracking-wider text-[10px]">
                <th className="p-4">Contact</th>
                <th className="p-4">Date</th>
                <th className="p-4">Delivery Channel</th>
                <th className="p-4">Autopilot</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredBirthdays.map((item) => {
                const dateStr = format(new Date(item.birthDate), 'MMM d, yyyy');
                return (
                  <tr key={item.id} className="border-b border-slate-900 hover:bg-slate-900/10 transition-colors">
                    <td className="p-4 font-bold text-slate-200">
                      <div className="flex items-center gap-2.5">
                        <div className="h-7.5 w-7.5 rounded-lg bg-slate-900 border border-slate-850 flex items-center justify-center font-bold text-slate-400">
                          {item.contactName[0]}
                        </div>
                        {item.contactName}
                      </div>
                    </td>
                    <td className="p-4 text-slate-400 font-medium">{dateStr} ({item.age} yrs)</td>
                    <td className="p-4 text-slate-400 font-bold uppercase flex items-center gap-1.5 pt-6">
                      {getChannelIcon(item.preferredChannel)}
                      {item.preferredChannel}
                    </td>
                    <td className="p-4">
                      <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold ${
                        item.isAutomated ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-slate-900 text-slate-500 border border-slate-800'
                      }`}>
                        {item.isAutomated ? 'AUTOPILOT' : 'MANUAL'}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Link
                          href={`/dashboard/messages/${item.id}`}
                          className="p-1 text-violet-400 hover:text-violet-300"
                        >
                          <Sparkles className="h-4 w-4" />
                        </Link>
                        <button onClick={() => openEdit(item)} className="p-1 text-slate-400 hover:text-slate-250">
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button onClick={() => triggerDelete(item.id)} className="p-1 text-red-500 hover:text-red-400">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Confirmation delete dialog */}
      <ConfirmationDialog
        isOpen={isDeleteOpen}
        title="Delete Birthday Reminder"
        description="Are you sure you want to delete this birthday reminder? This will also remove any drafted messages scheduled for them."
        confirmText="Delete"
        type="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)}
        onCancel={() => {
          setIsDeleteOpen(false);
          setDeletingId(null);
        }}
      />

      {/* ADD MODAL DIALOG */}
      <AnimatePresence>
        {isAddOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm"
              onClick={resetForm}
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative z-10 w-full max-w-md bg-slate-950 border border-slate-800 rounded-3xl p-6 shadow-2xl glass-card"
            >
              <div className="flex justify-between items-center border-b border-slate-900 pb-3 mb-4">
                <h3 className="text-lg font-bold text-slate-100">Add Birthday Reminder</h3>
                <button onClick={resetForm} className="text-slate-500 hover:text-slate-350"><X className="h-5 w-5" /></button>
              </div>

              <form onSubmit={handleAddSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Select Contact</label>
                  <select
                    value={formContactId}
                    onChange={(e) => setFormContactId(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-850 rounded-xl p-3 text-xs sm:text-sm text-slate-200 focus:outline-none cursor-pointer"
                  >
                    <option value="">Select a contact...</option>
                    {contacts.map(c => (
                      <option key={c.id} value={c.id}>{c.name} ({c.relationship})</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Birth Date</label>
                  <input
                    type="date"
                    value={formBirthDate}
                    onChange={(e) => setFormBirthDate(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-850 rounded-xl p-3 text-xs sm:text-sm text-slate-200 focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Preferred Delivery Channel</label>
                  <select
                    value={formChannel}
                    onChange={(e) => setFormChannel(e.target.value as any)}
                    className="w-full bg-slate-900 border border-slate-850 rounded-xl p-3 text-xs sm:text-sm text-slate-200 focus:outline-none cursor-pointer"
                  >
                    <option value="whatsapp">WhatsApp</option>
                    <option value="telegram">Telegram</option>
                    <option value="email">Email</option>
                  </select>
                </div>

                <div className="flex items-center justify-between bg-slate-900/40 p-3.5 border border-slate-900 rounded-xl mt-2">
                  <div>
                    <span className="text-xs font-bold text-slate-200 block">Autopilot Autopost</span>
                    <span className="text-[10px] text-slate-500 font-medium">Deliver greetings automatically without review.</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFormIsAutomated(!formIsAutomated)}
                    className="text-slate-500 hover:text-slate-350 cursor-pointer"
                  >
                    {formIsAutomated ? <ToggleRight className="h-7 w-7 text-emerald-400" /> : <ToggleLeft className="h-7 w-7" />}
                  </button>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-slate-900 mt-5">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="rounded-xl border border-slate-800 bg-slate-900/60 hover:bg-slate-900 px-4 py-2.5 text-xs font-bold text-slate-350"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={addMutation.isPending}
                    className="rounded-xl bg-gradient-to-r from-violet-650 to-indigo-650 hover:from-violet-550 hover:to-indigo-550 px-4 py-2.5 text-xs font-bold text-white shadow flex items-center gap-1.5"
                  >
                    {addMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Save Reminder
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* EDIT MODAL DIALOG */}
      <AnimatePresence>
        {isEditOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm"
              onClick={resetForm}
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative z-10 w-full max-w-md bg-slate-950 border border-slate-800 rounded-3xl p-6 shadow-2xl glass-card"
            >
              <div className="flex justify-between items-center border-b border-slate-900 pb-3 mb-4">
                <h3 className="text-lg font-bold text-slate-100">Edit Preferences</h3>
                <button onClick={resetForm} className="text-slate-500 hover:text-slate-350"><X className="h-5 w-5" /></button>
              </div>

              <form onSubmit={handleEditSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Contact</label>
                  <input
                    type="text"
                    disabled
                    className="w-full bg-slate-900/40 border border-slate-900 rounded-xl p-3 text-xs sm:text-sm text-slate-550 font-bold"
                    value={selectedBirthday?.contactName || ''}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Birth Date</label>
                  <input
                    type="date"
                    value={formBirthDate}
                    onChange={(e) => setFormBirthDate(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-850 rounded-xl p-3 text-xs sm:text-sm text-slate-200 focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Preferred Delivery Channel</label>
                  <select
                    value={formChannel}
                    onChange={(e) => setFormChannel(e.target.value as any)}
                    className="w-full bg-slate-900 border border-slate-850 rounded-xl p-3 text-xs sm:text-sm text-slate-200 focus:outline-none cursor-pointer"
                  >
                    <option value="whatsapp">WhatsApp</option>
                    <option value="telegram">Telegram</option>
                    <option value="email">Email</option>
                  </select>
                </div>

                <div className="flex items-center justify-between bg-slate-900/40 p-3.5 border border-slate-900 rounded-xl mt-2">
                  <div>
                    <span className="text-xs font-bold text-slate-200 block">Autopilot Autopost</span>
                    <span className="text-[10px] text-slate-500 font-medium">Deliver greetings automatically without review.</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFormIsAutomated(!formIsAutomated)}
                    className="text-slate-500 hover:text-slate-350 cursor-pointer"
                  >
                    {formIsAutomated ? <ToggleRight className="h-7 w-7 text-emerald-400" /> : <ToggleLeft className="h-7 w-7" />}
                  </button>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-slate-900 mt-5">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="rounded-xl border border-slate-800 bg-slate-900/60 hover:bg-slate-900 px-4 py-2.5 text-xs font-bold text-slate-350"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={updateMutation.isPending}
                    className="rounded-xl bg-gradient-to-r from-violet-650 to-indigo-650 hover:from-violet-550 hover:to-indigo-550 px-4 py-2.5 text-xs font-bold text-white shadow flex items-center gap-1.5"
                  >
                    {updateMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Save Changes
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
