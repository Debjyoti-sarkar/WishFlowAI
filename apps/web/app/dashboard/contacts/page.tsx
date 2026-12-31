'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { contactsApi } from '@/lib/api/contacts';
import { Contact } from '@/types';
import { PageHeader } from '@/components/shared/page-header';
import { ConfirmationDialog } from '@/components/shared/confirmation-dialog';
import { useUIStore } from '@/stores/ui-store';
import { 
  Search, 
  Plus, 
  Edit2, 
  Trash2, 
  Mail, 
  Phone, 
  Tag, 
  Globe, 
  X,
  Loader2,
  FileText,
  Upload,
  Grid,
  List
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function ContactsPage() {
  const queryClient = useQueryClient();
  const { addToast } = useUIStore();
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  
  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [relationshipFilter, setRelationshipFilter] = useState<string>('all');

  // Modals state
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Form states
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formRelationship, setFormRelationship] = useState<'friend' | 'family' | 'colleague' | 'client' | 'other'>('friend');
  const [formLanguage, setFormLanguage] = useState('English');
  const [formTags, setFormTags] = useState('');
  const [formNotes, setFormNotes] = useState('');

  // Queries
  const { data: contacts = [], isLoading } = useQuery({
    queryKey: ['contacts'],
    queryFn: contactsApi.getContacts,
  });

  // Mutations
  const addMutation = useMutation({
    mutationFn: contactsApi.addContact,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contacts'] });
      addToast('Contact added successfully!', 'success');
      resetForm();
    },
    onError: () => addToast('Failed to add contact.', 'error')
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<Contact> }) => 
      contactsApi.updateContact(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contacts'] });
      addToast('Contact details updated!', 'success');
      resetForm();
    },
    onError: () => addToast('Failed to update contact.', 'error')
  });

  const deleteMutation = useMutation({
    mutationFn: contactsApi.deleteContact,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contacts'] });
      queryClient.invalidateQueries({ queryKey: ['birthdays'] }); // Deleting contact removes birthdays
      addToast('Contact file deleted.', 'success');
      setIsDeleteOpen(false);
      setDeletingId(null);
    },
    onError: () => addToast('Failed to delete contact.', 'error')
  });

  // Simulated CSV Import Mutation
  const importMutation = useMutation({
    mutationFn: async () => {
      // Simulate network request
      await new Promise((resolve) => setTimeout(resolve, 1500));
      return [
        {
          name: 'Jane Doe',
          email: 'jane.doe@example.com',
          phone: '+1 (555) 0123',
          relationship: 'friend' as const,
          language: 'English',
          tags: ['Running', 'Tacos'],
          notes: 'Met at marathon. Casual tone.',
        },
        {
          name: 'Bob Miller',
          email: 'bob.m@example.com',
          phone: '+1 (555) 0456',
          relationship: 'client' as const,
          language: 'English',
          tags: ['Consulting', 'Real Estate'],
          notes: 'Partner account. Keep professional.',
        }
      ];
    },
    onSuccess: (newContacts) => {
      newContacts.forEach(c => contactsApi.addContact(c));
      queryClient.invalidateQueries({ queryKey: ['contacts'] });
      addToast(`Import complete! 2 new contacts loaded.`, 'success');
    },
    onError: () => addToast('Failed to import contacts.', 'error')
  });

  const handleImport = () => {
    importMutation.mutate();
  };

  const resetForm = () => {
    setIsAddOpen(false);
    setIsEditOpen(false);
    setSelectedContact(null);
    setFormName('');
    setFormEmail('');
    setFormPhone('');
    setFormRelationship('friend');
    setFormLanguage('English');
    setFormTags('');
    setFormNotes('');
  };

  const openEdit = (contact: Contact) => {
    setSelectedContact(contact);
    setFormName(contact.name);
    setFormEmail(contact.email);
    setFormPhone(contact.phone);
    setFormRelationship(contact.relationship);
    setFormLanguage(contact.language);
    setFormTags(contact.tags.join(', '));
    setFormNotes(contact.notes);
    setIsEditOpen(true);
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName || !formEmail) {
      addToast('Please enter a name and email.', 'error');
      return;
    }

    addMutation.mutate({
      name: formName,
      email: formEmail,
      phone: formPhone,
      relationship: formRelationship,
      language: formLanguage,
      tags: formTags.split(',').map(t => t.trim()).filter(t => t !== ''),
      notes: formNotes,
    });
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedContact) return;

    updateMutation.mutate({
      id: selectedContact.id,
      updates: {
        name: formName,
        email: formEmail,
        phone: formPhone,
        relationship: formRelationship,
        language: formLanguage,
        tags: formTags.split(',').map(t => t.trim()).filter(t => t !== ''),
        notes: formNotes,
      }
    });
  };

  const triggerDelete = (id: string) => {
    setDeletingId(id);
    setIsDeleteOpen(true);
  };

  // Filter
  const filteredContacts = contacts.filter(c => {
    const matchSearch = c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                        c.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchRelationship = relationshipFilter === 'all' || c.relationship === relationshipFilter;
    return matchSearch && matchRelationship;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Contacts"
        description="Maintain connections profiles, custom tags, language settings, and notes."
      >
        <button
          onClick={handleImport}
          disabled={importMutation.isPending}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/60 hover:bg-slate-900 text-xs font-bold text-slate-350 hover:text-slate-100 px-4 py-2.5 shadow-sm disabled:opacity-50 cursor-pointer"
        >
          {importMutation.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Upload className="h-4 w-4" />
          )}
          Import CSV
        </button>
        <button
          onClick={() => setIsAddOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-650 to-indigo-650 hover:from-violet-550 hover:to-indigo-550 text-xs font-bold text-white px-4 py-2.5 shadow-lg shadow-violet-600/10 transition-all duration-200 active:scale-98 cursor-pointer"
        >
          <Plus className="h-4 w-4" /> Add Contact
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
              placeholder="Search contacts by name or email..."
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
        </div>

        {/* View mode toggle */}
        <div className="flex bg-slate-900 border border-slate-850 rounded-xl p-1 self-end md:self-auto">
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

      {/* Contacts Listings */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="glass-card rounded-2xl h-44 border border-slate-900 animate-pulse" />
          ))}
        </div>
      ) : filteredContacts.length === 0 ? (
        <div className="py-12 bg-slate-950/10 rounded-2xl border border-dashed border-slate-900 text-center">
          <p className="text-xs sm:text-sm text-slate-500 font-semibold">No contacts found.</p>
        </div>
      ) : viewMode === 'grid' ? (
        /* GRID VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredContacts.map((contact) => (
            <div
              key={contact.id}
              className="glass-card rounded-2xl p-5 border border-slate-900 bg-slate-950/40 relative overflow-hidden flex flex-col justify-between min-h-[200px] hover:border-slate-800 transition-colors"
            >
              <div>
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-3">
                    <div className={`h-10 w-10 rounded-2xl bg-gradient-to-tr ${contact.avatarColor} flex items-center justify-center font-extrabold text-sm text-white shadow`}>
                      {contact.name[0]}
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-200 text-sm">{contact.name}</h4>
                      <span className="inline-block text-[9px] font-extrabold text-violet-400 bg-violet-500/10 border border-violet-500/20 px-2 py-0.5 rounded-full uppercase tracking-wider mt-0.5">
                        {contact.relationship}
                      </span>
                    </div>
                  </div>
                  
                  {/* Actions dropdown */}
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => openEdit(contact)}
                      className="h-7 w-7 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 flex items-center justify-center shadow-inner cursor-pointer"
                      title="Edit Contact"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => triggerDelete(contact.id)}
                      className="h-7 w-7 rounded-lg bg-slate-900 border border-slate-850 text-red-500/80 hover:text-red-400 flex items-center justify-center shadow-inner cursor-pointer"
                      title="Delete Contact"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Sub info */}
                <div className="mt-4 space-y-2 text-xs font-semibold text-slate-400">
                  <div className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 text-slate-600 shrink-0" />
                    <span className="truncate">{contact.email}</span>
                  </div>
                  {contact.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5 text-slate-600 shrink-0" />
                      <span>{contact.phone}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <Globe className="h-3.5 w-3.5 text-slate-600 shrink-0" />
                    <span>Language: {contact.language}</span>
                  </div>
                </div>
              </div>

              {/* Tags and notes preview */}
              <div className="border-t border-slate-900 pt-3 mt-4 flex flex-wrap gap-1.5">
                {contact.tags.slice(0, 3).map(tag => (
                  <span key={tag} className="text-[9px] font-bold bg-slate-900 border border-slate-850 px-2 py-0.5 rounded text-slate-500">
                    {tag}
                  </span>
                ))}
                {contact.tags.length > 3 && (
                  <span className="text-[9px] font-bold text-slate-500">+{contact.tags.length - 3} more</span>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* LIST VIEW */
        <div className="glass-card rounded-2xl border border-slate-900 bg-slate-950/40 overflow-hidden">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-900 text-slate-500 font-extrabold uppercase tracking-wider text-[10px]">
                <th className="p-4">Name</th>
                <th className="p-4">Email</th>
                <th className="p-4">Phone</th>
                <th className="p-4">Relationship</th>
                <th className="p-4">Language</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredContacts.map((contact) => (
                <tr key={contact.id} className="border-b border-slate-900 hover:bg-slate-900/10 transition-colors">
                  <td className="p-4 font-bold text-slate-200">
                    <div className="flex items-center gap-2.5">
                      <div className="h-7.5 w-7.5 rounded-lg bg-slate-900 border border-slate-850 flex items-center justify-center font-bold text-slate-400">
                        {contact.name[0]}
                      </div>
                      {contact.name}
                    </div>
                  </td>
                  <td className="p-4 text-slate-400 font-medium">{contact.email}</td>
                  <td className="p-4 text-slate-450">{contact.phone || '-'}</td>
                  <td className="p-4 uppercase text-[10px] font-bold text-violet-400">{contact.relationship}</td>
                  <td className="p-4 text-slate-450">{contact.language}</td>
                  <td className="p-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button onClick={() => openEdit(contact)} className="p-1 text-slate-400 hover:text-slate-250 cursor-pointer">
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button onClick={() => triggerDelete(contact.id)} className="p-1 text-red-500 hover:text-red-450 cursor-pointer">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Confirmation delete dialog */}
      <ConfirmationDialog
        isOpen={isDeleteOpen}
        title="Delete Contact File"
        description="Are you sure you want to delete this contact? This will remove all their details, birthdays, and scheduled messages associated with them."
        confirmText="Delete"
        type="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)}
        onCancel={() => {
          setIsDeleteOpen(false);
          setDeletingId(null);
        }}
      />

      {/* ADD/EDIT CONTACT DIALOG */}
      <AnimatePresence>
        {(isAddOpen || isEditOpen) && (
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
              className="relative z-10 w-full max-w-md bg-slate-950 border border-slate-800 rounded-3xl p-6 shadow-2xl glass-card max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center border-b border-slate-900 pb-3 mb-4">
                <h3 className="text-lg font-bold text-slate-100">
                  {isAddOpen ? 'Add Contact Profile' : 'Edit Contact Profile'}
                </h3>
                <button onClick={resetForm} className="text-slate-500 hover:text-slate-350"><X className="h-5 w-5" /></button>
              </div>

              <form onSubmit={isAddOpen ? handleAddSubmit : handleEditSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Full Name</label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-850 rounded-xl p-3 text-xs sm:text-sm text-slate-250 focus:outline-none"
                    placeholder="Rahul Sharma"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Email Address</label>
                  <input
                    type="email"
                    required
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-850 rounded-xl p-3 text-xs sm:text-sm text-slate-250 focus:outline-none"
                    placeholder="name@example.com"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Phone Number</label>
                  <input
                    type="text"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-850 rounded-xl p-3 text-xs sm:text-sm text-slate-250 focus:outline-none"
                    placeholder="+91 98765 43210"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Relationship</label>
                    <select
                      value={formRelationship}
                      onChange={(e) => setFormRelationship(e.target.value as any)}
                      className="w-full bg-slate-900 border border-slate-850 rounded-xl p-3 text-xs sm:text-sm text-slate-200 focus:outline-none cursor-pointer"
                    >
                      <option value="friend">Friend</option>
                      <option value="family">Family</option>
                      <option value="colleague">Colleague</option>
                      <option value="client">Client</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Language</label>
                    <select
                      value={formLanguage}
                      onChange={(e) => setFormLanguage(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-850 rounded-xl p-3 text-xs sm:text-sm text-slate-200 focus:outline-none cursor-pointer"
                    >
                      <option value="English">English</option>
                      <option value="English + Hindi">English + Hindi</option>
                      <option value="Spanish">Spanish</option>
                      <option value="French">French</option>
                      <option value="German">German</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Interests Tags (comma separated)</label>
                  <input
                    type="text"
                    value={formTags}
                    onChange={(e) => setFormTags(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-850 rounded-xl p-3 text-xs sm:text-sm text-slate-250 focus:outline-none"
                    placeholder="Coffee, Gardening, Startups"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">AI Personality Notes</label>
                  <textarea
                    value={formNotes}
                    onChange={(e) => setFormNotes(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-850 rounded-xl p-3 text-xs sm:text-sm text-slate-250 focus:outline-none h-20 resize-none"
                    placeholder="Lives in Vancouver. Prefers friendly casual messages."
                  />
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
                    disabled={addMutation.isPending || updateMutation.isPending}
                    className="rounded-xl bg-gradient-to-r from-violet-650 to-indigo-650 hover:from-violet-550 hover:to-indigo-550 px-4 py-2.5 text-xs font-bold text-white shadow flex items-center gap-1.5"
                  >
                    {(addMutation.isPending || updateMutation.isPending) && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    )}
                    Save Contact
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
