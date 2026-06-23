import { supabase } from './supabase-client';
import { Message, MessageStatus } from '@/types';
import { db } from './mock-data';

const isSupabaseConfigured = () => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
  return url && key && !url.includes('your-project-id');
};

const messageTemplates: Record<string, string[]> = {
  warm: [
    "Happy Birthday, {name}! 🎂 I'm so incredibly grateful to have you in my life. I hope this year brings you endless joy, peace, and success in everything you do. You deserve the best!",
    "Wishing you the warmest of birthdays, {name}! 🎉 You bring so much light and positivity to everyone around you. May your special day be as wonderful and special as you are.",
    "To a truly special person, Happy Birthday {name}! 🌟 May this new chapter of your life be filled with wonderful memories, laughter, and all the things you love most. Have a beautiful day!"
  ],
  funny: [
    "Happy Birthday, {name}! 🥳 Congratulations on surviving another year of my friendship. That deserves a medal, or at least a very large slice of cake! Have a blast!",
    "Another year, another wrinkles check, {name}! 🎂 Don't worry, they're just wisdom lines (or from laughing too hard at my jokes). Wishing you a hilarious and fun day!",
    "Happy Birthday, {name}! 🎁 A wise person once said, 'Age is just a number.' A wiser person said, 'Don't think about it, just eat the cake.' Let's do the latter! Cheers!"
  ],
  professional: [
    "Dear {name}, wishing you a very happy birthday! I hope you have a wonderful day of celebration and relaxation. It is a pleasure working alongside you, and I wish you continued success.",
    "Happy Birthday, {name}! 👔 Wishing you a prosperous and rewarding year ahead. Thank you for all your support and collaboration. Hope you enjoy your special day.",
    "Wishing you a very happy birthday and a successful year ahead, {name}. May this new year of life bring you exciting new projects, growth, and achievements."
  ],
  poetic: [
    "Happy Birthday, {name}! 🕊️ May the sun shine a little brighter on your path today, and may the year ahead unfold like a beautiful story, rich with joy, love, and wonder.",
    "Wishing you a day of quiet peace and loud celebrations, {name}. ✨ Like a fine vintage, may your life gather sweetness, warmth, and beautiful moments with each passing year.",
    "To a soul of depth and beauty, Happy Birthday {name}. 🌸 May the winds carry your dreams to fruition, and may your heart always be a home for laughter and gratitude."
  ],
  casual: [
    "Happy Birthday, {name}! 🎉 Hope you have an awesome day with friends and family. Let's catch up and celebrate soon. Cheers to a great year ahead!",
    "Hey {name}, wishing you a super happy birthday! 🎂 Hope you get to relax and eat way too much cake today. Have a good one!",
    "Happy Birthday, {name}! 🥳 Hope it's a great one. Wishing you all the best this year. Let's hang out soon!"
  ]
};

export const messagesApi = {
  getMessages: async (): Promise<Message[]> => {
    if (!isSupabaseConfigured()) {
      return db.getMessages();
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from('messages')
      .select('*, contacts ( name )')
      .eq('user_id', user.id);

    if (error) throw error;

    return (data || []).map((row: any) => ({
      id: row.id,
      birthdayId: row.birthday_id || 'b-temp',
      contactId: row.contact_id,
      contactName: row.contacts?.name || 'Unknown Contact',
      content: row.content,
      tone: row.tone || 'casual',
      language: row.language || 'English',
      status: row.status as MessageStatus,
      deliveryChannel: (row.channel === 'Email' ? 'email' : row.channel === 'Telegram' ? 'telegram' : 'whatsapp'),
      scheduledFor: row.scheduled_for,
      sentAt: row.sent_at || undefined,
      lastUpdated: row.created_at,
    }));
  },

  approveMessage: async (id: string): Promise<Message> => {
    if (!isSupabaseConfigured()) {
      const updated = db.updateMessage(id, { status: 'scheduled' });
      if (!updated) throw new Error('Message not found');
      return updated;
    }

    const { data, error } = await supabase
      .from('messages')
      .update({ status: 'scheduled' })
      .eq('id', id)
      .select('*, contacts ( name )')
      .single();

    if (error) throw error;

    // Create delivery log in Supabase too
    const channelName = data.channel;
    await supabase.from('delivery_logs').insert({
      user_id: data.user_id,
      message_id: data.id,
      contact_name: data.contacts?.name || 'Unknown',
      channel: channelName,
      status: 'scheduled',
      timestamp: data.scheduled_for,
    });

    return {
      id: data.id,
      birthdayId: data.birthday_id || 'b-temp',
      contactId: data.contact_id,
      contactName: data.contacts?.name || 'Unknown Contact',
      content: data.content,
      tone: data.tone || 'casual',
      language: data.language || 'English',
      status: data.status as MessageStatus,
      deliveryChannel: (data.channel === 'Email' ? 'email' : data.channel === 'Telegram' ? 'telegram' : 'whatsapp'),
      scheduledFor: data.scheduled_for,
      sentAt: data.sent_at || undefined,
      lastUpdated: data.created_at,
    };
  },

  regenerateMessage: async (id: string, tone?: string, language?: string): Promise<Message> => {
    if (!isSupabaseConfigured()) {
      const existing = db.getMessages().find(m => m.id === id);
      if (!existing) throw new Error('Message not found');
      
      const finalTone = tone || existing.tone;
      const name = existing.contactName;
      const options = messageTemplates[finalTone] || messageTemplates.casual;
      let newContent = options[Math.floor(Math.random() * options.length)];
      newContent = newContent.replace('{name}', name);
      
      if (language === 'Hindi' || (language && language.includes('Hindi'))) {
        newContent = `${newContent} (जन्मदिन की हार्दिक शुभकामनाएं!) 🌸`;
      } else if (language === 'Spanish') {
        newContent = `¡Feliz cumpleaños, ${name}! 🎂 Que tengas un día maravilloso lleno de alegría.`;
      }

      const updated = db.updateMessage(id, { 
        content: newContent,
        tone: finalTone,
        language: language || existing.language,
        lastUpdated: new Date().toISOString()
      });
      return updated!;
    }

    const { data: existingMsg, error: fetchErr } = await supabase
      .from('messages')
      .select('*, contacts ( name )')
      .eq('id', id)
      .single();

    if (fetchErr || !existingMsg) throw new Error('Message not found');

    const finalTone = tone || existingMsg.tone || 'casual';
    const name = existingMsg.contacts?.name || 'Friend';
    const options = messageTemplates[finalTone] || messageTemplates.casual;
    let newContent = options[Math.floor(Math.random() * options.length)];
    newContent = newContent.replace('{name}', name);
    
    if (language === 'Hindi' || (language && language.includes('Hindi'))) {
      newContent = `नमस्ते ${name}! जन्मदिन की बधाई! 🌸 ` + newContent;
    } else if (language === 'Spanish') {
      newContent = `¡Feliz cumpleaños, ${name}! 🎂 Que tengas un día maravilloso lleno de alegría. ` + newContent;
    }

    const { data, error } = await supabase
      .from('messages')
      .update({
        content: newContent,
        tone: finalTone,
        language: language || existingMsg.language,
      })
      .eq('id', id)
      .select('*, contacts ( name )')
      .single();

    if (error) throw error;

    return {
      id: data.id,
      birthdayId: data.birthday_id || 'b-temp',
      contactId: data.contact_id,
      contactName: data.contacts?.name || 'Unknown Contact',
      content: data.content,
      tone: data.tone || 'casual',
      language: data.language || 'English',
      status: data.status as MessageStatus,
      deliveryChannel: (data.channel === 'Email' ? 'email' : data.channel === 'Telegram' ? 'telegram' : 'whatsapp'),
      scheduledFor: data.scheduled_for,
      sentAt: data.sent_at || undefined,
      lastUpdated: data.created_at,
    };
  },

  generateMessage: async (params: {
    contactId: string;
    birthdayId: string;
    contactName: string;
    tone: string;
    language: string;
    interests?: string[];
    notes?: string;
  }): Promise<Message[]> => {
    // Generate variations client-side (to simulate AI generation pipeline)
    const options = messageTemplates[params.tone] || messageTemplates.casual;
    const variations = options.map((template, index) => {
      let content = template.replace('{name}', params.contactName);
      
      if (params.interests && params.interests.length > 0 && index === 0) {
        content = content.replace('You deserve the best!', `Hope you find time to enjoy your favorite things like ${params.interests.join(', ')}! You deserve the best!`);
        content = content.replace('Have a blast!', `Maybe celebrate with some ${params.interests[0]}? Have a blast!`);
      }
      
      if (params.notes && index === 1) {
        content += ` (Thinking about your goal: "${params.notes.substring(0, 30)}...")`;
      }

      if (params.language === 'Hindi' || params.language.includes('Hindi')) {
        content = `नमस्ते ${params.contactName}! जन्मदिन की बधाई! 🌸 ` + content;
      } else if (params.language === 'Spanish') {
        content = `¡Hola ${params.contactName}! ` + content;
      }

      return {
        id: `m-draft-${index}-${Date.now()}`,
        birthdayId: params.birthdayId,
        contactId: params.contactId,
        contactName: params.contactName,
        content,
        tone: params.tone,
        language: params.language,
        status: 'draft' as MessageStatus,
        deliveryChannel: 'whatsapp' as 'whatsapp' | 'email' | 'telegram',
        scheduledFor: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        lastUpdated: new Date().toISOString()
      };
    });

    return variations;
  },

  saveMessageDraft: async (
    id: string, 
    content: string, 
    status: MessageStatus, 
    channel: 'email' | 'telegram' | 'whatsapp', 
    scheduledTime: string,
    contactId?: string,
    birthdayId?: string
  ): Promise<Message> => {
    if (!isSupabaseConfigured()) {
      const updated = db.updateMessage(id, {
        content,
        status,
        deliveryChannel: channel,
        scheduledFor: scheduledTime,
        lastUpdated: new Date().toISOString()
      });
      if (!updated) {
        const original = db.getMessages().find(m => m.id === id);
        if (original) return original;
        
        const newMsg: Message = {
          id,
          birthdayId: birthdayId || 'b-temp',
          contactId: contactId || 'c-temp',
          contactName: 'Temp',
          content,
          tone: 'casual',
          language: 'English',
          status,
          deliveryChannel: channel,
          scheduledFor: scheduledTime,
          lastUpdated: new Date().toISOString()
        };
        return db.addMessage(newMsg);
      }
      return updated;
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    // Convert channel name to snake case matching database constraint check check (Email, Telegram, WhatsApp)
    const channelName = channel === 'email' ? 'Email' : channel === 'telegram' ? 'Telegram' : 'WhatsApp';

    // Check if message already exists
    const cleanId = id.startsWith('m-draft-') ? null : id;

    let resData: any = null;

    if (cleanId) {
      const { data, error } = await supabase
        .from('messages')
        .update({
          content,
          status,
          channel: channelName,
          scheduled_for: scheduledTime,
        })
        .eq('id', cleanId)
        .select('*, contacts ( name )')
        .single();

      if (!error) resData = data;
    }

    if (!resData) {
      // Create new message draft
      const { data, error } = await supabase
        .from('messages')
        .insert({
          user_id: user.id,
          contact_id: contactId,
          birthday_id: birthdayId,
          content,
          status,
          channel: channelName,
          scheduled_for: scheduledTime,
          tone: 'casual',
          language: 'English',
        })
        .select('*, contacts ( name )')
        .single();

      if (error) throw error;
      resData = data;
    }

    return {
      id: resData.id,
      birthdayId: resData.birthday_id || 'b-temp',
      contactId: resData.contact_id,
      contactName: resData.contacts?.name || 'Unknown Contact',
      content: resData.content,
      tone: resData.tone || 'casual',
      language: resData.language || 'English',
      status: resData.status as MessageStatus,
      deliveryChannel: (resData.channel === 'Email' ? 'email' : resData.channel === 'Telegram' ? 'telegram' : 'whatsapp'),
      scheduledFor: resData.scheduled_for,
      sentAt: resData.sent_at || undefined,
      lastUpdated: resData.created_at,
    };
  }
};
