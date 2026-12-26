import React, { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ChevronLeft, Download, Eye, EyeOff, Image as ImageIcon,
  LogOut, Mail, MessageCircle, Moon, Palette, Plus, Search,
  Send, Settings, SlidersHorizontal, Smile, Sun, Trash2, User, Users, X,
  CheckCheck, Loader2
} from 'lucide-react'
import { supabase, isSupabaseConfigured } from './lib/supabase'

const LOGO_SRC = `${import.meta.env.BASE_URL}chatbox-logo.svg`

const THEMES = {
  'Aurora Blue': 'linear-gradient(135deg,#bcdcff 0%,#d9cdfa 48%,#bff3ef 100%)',
  'Galaxy Purple': 'linear-gradient(135deg,#7a63bd 0%,#b49ad9 48%,#eea8c8 100%)',
  'Pink Cloud': 'linear-gradient(135deg,#ffd0df 0%,#f4c1ea 45%,#d7caff 100%)',
  'Liquid Glass': 'linear-gradient(135deg,#a8ddff 0%,#d5c4ff 52%,#f8daf5 100%)',
  'Sunset Gradient': 'linear-gradient(135deg,#ffc4a3 0%,#ea92b8 48%,#8e92cf 100%)',
  'Ocean Blue': 'linear-gradient(135deg,#87cbe9 0%,#93b5e8 50%,#a7d8d7 100%)',
  'Midnight Glass': 'linear-gradient(135deg,#1f2a56 0%,#4b3a73 50%,#755d91 100%)',
  'Pastel Dream': 'linear-gradient(135deg,#fde2ca 0%,#d9cffc 50%,#bdebf3 100%)',
}

function Logo({ small = false }) {
  return (
    <div className={`brand ${small ? 'brand-small' : ''}`}>
      <img src={LOGO_SRC} alt="ChatBox" />
      {!small && <span>ChatBox</span>}
    </div>
  )
}

function Background({ appearance }) {
  const theme = appearance?.wallpaper?.startsWith('http')
    ? `url("${appearance.wallpaper}") center/cover`
    : THEMES[appearance?.theme] || THEMES['Aurora Blue']
  return (
    <div className="background" style={{
      background: theme,
      filter: `brightness(${appearance?.brightness ?? 100}%)`,
    }}>
      <div className="orb orb-one" />
      <div className="orb orb-two" />
      <div className="orb orb-three" />
      <div className="orb orb-four" />
    </div>
  )
}

function Loading() {
  return (
    <motion.div className="loading-screen" exit={{ opacity: 0 }} transition={{ duration: 0.6 }}>
      <div className="particles">{Array.from({ length: 10 }).map((_, i) => <i key={i} />)}</div>
      <motion.div className="loading-logo" initial={{ scale: 0.75, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 110 }}>
        <div className="logo-shine" />
        <img src={LOGO_SRC} alt="" />
      </motion.div>
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>ChatBox</motion.div>
    </motion.div>
  )
}

function GlassInput({ icon: Icon, type = 'text', ...props }) {
  const [visible, setVisible] = useState(false)
  const password = type === 'password'
  return (
    <label className="input-shell">
      {Icon && <Icon size={18} />}
      <input {...props} type={password && visible ? 'text' : type} />
      {password && (
        <button type="button" className="icon-button small" onClick={() => setVisible(v => !v)} aria-label="Toggle password">
          {visible ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      )}
    </label>
  )
}

function AuthPage({ mode, setMode, onLogin, statusMessage }) {
  const [values, setValues] = useState({ name: '', username: '', email: '', password: '', confirm: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const update = (key, value) => setValues(v => ({ ...v, [key]: value }))
  const changeMode = (nextMode) => {
    setError('')
    setMode(nextMode)
  }

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (!isSupabaseConfigured) throw new Error('Connect Supabase to enable account access. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your hosting environment or local .env file.')
      if (mode === 'reset') {
        if (values.password.length < 8) throw new Error('Password must be at least 8 characters.')
        if (values.password !== values.confirm) throw new Error('Passwords do not match.')
        const { error: updateError } = await supabase.auth.updateUser({ password: values.password })
        if (updateError) throw updateError
        setError('Password updated. You can now log in.')
        await supabase.auth.signOut()
        setMode('login')
      } else if (mode === 'signup') {
        if (!values.name.trim() || !values.username.trim()) throw new Error('Full name and username are required.')
        if (!/^[a-zA-Z0-9_]{3,24}$/.test(values.username)) throw new Error('Username must be 3–24 letters, numbers or underscores.')
        if (values.password.length < 8) throw new Error('Password must be at least 8 characters.')
        if (values.password !== values.confirm) throw new Error('Passwords do not match.')
        const { error: signUpError } = await supabase.auth.signUp({
          email: values.email,
          password: values.password,
          options: { data: { full_name: values.name, username: values.username } },
        })
        if (signUpError) throw signUpError
        setError('Account created. Check your email if confirmation is enabled.')
      } else if (mode === 'forgot') {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(values.email, {
          redirectTo: new URL(import.meta.env.BASE_URL, window.location.origin).toString(),
        })
        if (resetError) throw resetError
        setError('Password reset instructions have been sent to your email.')
      } else {
        await onLogin(values.email, values.password)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const title = mode === 'signup' ? 'Create your account' : mode === 'forgot' ? 'Reset your password' : mode === 'reset' ? 'Choose a new password' : 'Welcome back'
  return (
    <motion.main className="auth-wrap" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <Background appearance={{ theme: 'Aurora Blue', brightness: 100 }} />
      <motion.section className="glass auth-card" initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
        <Logo />
        <h1>{title}</h1>
        <p className="auth-subtitle">{!isSupabaseConfigured ? 'Account access requires Supabase. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your hosting environment or local .env file to enable sign up, login, and password reset.' : mode === 'forgot' ? 'Enter the email connected to your account.' : mode === 'reset' ? 'Choose a strong password for your account.' : mode === 'signup' ? 'Join your conversations.' : 'Sign in to continue your conversations.'}</p>
        <form onSubmit={submit}>
          {mode === 'signup' && (
            <>
              <GlassInput icon={User} placeholder="Full name" value={values.name} onChange={e => update('name', e.target.value)} required />
              <GlassInput icon={User} placeholder="Username" value={values.username} onChange={e => update('username', e.target.value)} required />
            </>
          )}
          {mode !== 'signup' && mode !== 'reset' && <GlassInput icon={Mail} type="email" placeholder="Email address" value={values.email} onChange={e => update('email', e.target.value)} required />}
          {mode === 'signup' && <GlassInput icon={Mail} type="email" placeholder="Email address" value={values.email} onChange={e => update('email', e.target.value)} required />}
          {(mode !== 'forgot') && (
            <GlassInput icon={SlidersHorizontal} type="password" placeholder="Password" value={values.password} onChange={e => update('password', e.target.value)} required />
          )}
          {(mode === 'signup' || mode === 'reset') && <GlassInput icon={SlidersHorizontal} type="password" placeholder="Confirm password" value={values.confirm} onChange={e => update('confirm', e.target.value)} required />}
          {mode === 'login' && (
            <div className="form-row">
              <label><input type="checkbox" /> <span>Remember me</span></label>
              <button type="button" className="text-button" onClick={() => changeMode('forgot')}>Forgot password?</button>
            </div>
          )}
          {statusMessage && <div className="notice" role="status">{statusMessage}</div>}
          {error && <div className="notice">{error}</div>}
          <motion.button className="primary-button" whileTap={{ scale: 0.98 }} disabled={busy}>
            {busy ? <Loader2 className="spin" size={18} /> : mode === 'signup' ? 'Create account' : mode === 'forgot' ? 'Send reset link' : mode === 'reset' ? 'Update password' : 'Log in'}
          </motion.button>
        </form>
        {mode !== 'reset' && (
          <button className="switch-auth" onClick={() => changeMode(mode === 'login' ? 'signup' : 'login')}>
            {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}<strong>{mode === 'login' ? 'Create account' : 'Log in'}</strong>
          </button>
        )}
      </motion.section>
    </motion.main>
  )
}

function FloatingNav({ active, setActive }) {
  const items = [
    ['Chats', MessageCircle],
    ['Contacts', Users],
    ['Profile', User],
    ['Appearance', Palette],
    ['Settings', Settings],
  ]
  return (
    <nav className="floating-nav">
      {items.map(([label, Icon]) => (
        <button key={label} className={active === label ? 'active' : ''} onClick={() => setActive(label)}>
          {active === label && <motion.span className="nav-indicator" layoutId="nav-indicator" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
          <Icon size={18} /><span>{label}</span>
        </button>
      ))}
    </nav>
  )
}

function Dashboard({ session, profile, setProfile, statusMessage }) {
  const [active, setActive] = useState('Chats')
  const [conversations, setConversations] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [messages, setMessages] = useState([])
  const [query, setQuery] = useState('')
  const [contactQuery, setContactQuery] = useState('')
  const [contacts, setContacts] = useState([])
  const [message, setMessage] = useState('')
  const [typing, setTyping] = useState(false)
  const [mobileChat, setMobileChat] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [imagePreview, setImagePreview] = useState(null)
  const [notice, setNotice] = useState('')
  const [emojiOpen, setEmojiOpen] = useState(false)
  const [appearance, setAppearance] = useState(profile?.appearance || { theme: 'Aurora Blue', brightness: 100, blur: 28, transparency: 82, mode: 'light', wallpaper: null })
  const listEnd = useRef(null)
  const fileInput = useRef(null)
  const typingChannel = useRef(null)

  const selected = conversations.find(c => c.id === selectedId)

  useEffect(() => {
    if (statusMessage) setNotice(statusMessage)
  }, [statusMessage])

  const loadConversations = async () => {
    const { data, error } = await supabase
      .from('conversation_participants')
      .select('conversation_id, unread_count, conversations(id,created_at,conversation_participants(user_id, unread_count, profiles(id,full_name,username,avatar_url,is_online,last_seen)))')
      .eq('user_id', session.user.id)
      .order('joined_at', { ascending: false })
    if (error) { setNotice(error.message); return }
    setConversations((data || []).map(row => {
      const conversation = row.conversations
      const peers = conversation?.conversation_participants?.filter(p => p.user_id !== session.user.id) || []
      return { ...conversation, unread_count: row.unread_count, peer: peers[0]?.profiles || null }
    }).filter(c => c.id))
  }

  useEffect(() => {
    loadConversations()
  }, [session.user.id])

  useEffect(() => {
    if (!selectedId) { setMessages([]); return }
    supabase.from('messages')
      .select('*')
      .eq('conversation_id', selectedId)
      .order('created_at', { ascending: true })
      .then(({ data, error }) => {
        if (error) setNotice(error.message)
        else setMessages(data || [])
      })

    supabase.from('conversation_participants')
      .update({ unread_count: 0 })
      .eq('conversation_id', selectedId)
      .eq('user_id', session.user.id)
      .then(({ error }) => {
        if (error) setNotice(error.message)
        else loadConversations()
      })

    const channel = supabase.channel(`conversation:${selectedId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages', filter: `conversation_id=eq.${selectedId}` }, payload => {
        if (payload.eventType === 'DELETE') setMessages(prev => prev.filter(m => m.id !== payload.old.id))
        else setMessages(prev => {
          const exists = prev.some(m => m.id === payload.new.id)
          return exists ? prev.map(m => m.id === payload.new.id ? payload.new : m) : [...prev, payload.new]
        })
      })
      .on('broadcast', { event: 'typing' }, payload => setTyping(payload.payload.user_id !== session.user.id))
      .subscribe()
    typingChannel.current = channel
    return () => {
      typingChannel.current = null
      supabase.removeChannel(channel)
    }
  }, [selectedId])

  useEffect(() => {
    if (!isSupabaseConfigured) return
    const presenceChannel = supabase.channel('online-presence')
      .on('presence', { event: 'sync' }, () => {})
      .subscribe(async status => {
        if (status === 'SUBSCRIBED') {
          await supabase.from('profiles').update({ is_online: true, last_seen: new Date().toISOString() }).eq('id', session.user.id)
          await presenceChannel.track({ user_id: session.user.id })
        }
      })
    return () => {
      supabase.from('profiles').update({ is_online: false, last_seen: new Date().toISOString() }).eq('id', session.user.id)
      supabase.removeChannel(presenceChannel)
    }
  }, [])

  useEffect(() => { listEnd.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  const sendMessage = async (event) => {
    event?.preventDefault?.()
    if (!selectedId || (!message.trim() && !imagePreview)) return
    const payload = { conversation_id: selectedId, sender_id: session.user.id, content: message.trim() || null, image_url: imagePreview?.url || null, status: 'sent' }
    const { error } = await supabase.from('messages').insert(payload)
    if (error) { setNotice(error.message); return }
    setMessage('')
    setImagePreview(null)
  }

  const uploadImage = async (file) => {
    if (!file || !file.type.startsWith('image/')) return
    setUploading(true)
    try {
      const path = `${session.user.id}/${crypto.randomUUID()}-${file.name}`
      const { error } = await supabase.storage.from('chat-images').upload(path, file)
      if (error) throw error
      const { data } = supabase.storage.from('chat-images').getPublicUrl(path)
      setImagePreview({ url: data.publicUrl, name: file.name })
    } catch (error) {
      setNotice(error.message)
    } finally {
      setUploading(false)
    }
  }

  const deleteMessage = async (id) => {
    const { error } = await supabase.from('messages').delete().eq('id', id).eq('sender_id', session.user.id)
    if (error) setNotice(error.message)
  }

  const searchContacts = async (value) => {
    setContactQuery(value)
    if (!value.trim()) { setContacts([]); return }
    const { data, error } = await supabase.from('profiles')
      .select('id,full_name,username,avatar_url,is_online,last_seen')
      .neq('id', session.user.id)
      .or(`full_name.ilike.%${value}%,username.ilike.%${value}%`)
      .limit(12)
    if (error) { setNotice(error.message); return }
    setContacts(data || [])
  }

  const startConversation = async (contact) => {
    const { data: existing, error: existingError } = await supabase
      .from('conversation_participants')
      .select('conversation_id')
      .eq('user_id', session.user.id)
    if (existingError) { setNotice(existingError.message); return }
    let found = null
    for (const row of existing || []) {
      const { data: peers, error } = await supabase.from('conversation_participants').select('user_id').eq('conversation_id', row.conversation_id)
      if (error) { setNotice(error.message); return }
      if (peers?.length === 2 && peers.some(p => p.user_id === contact.id)) { found = row.conversation_id; break }
    }
    if (!found) {
      const { data: created, error } = await supabase.from('conversations').insert({ created_by: session.user.id }).select().single()
      if (error) { setNotice(error.message); return }
      found = created.id
      const { error: participantError } = await supabase.from('conversation_participants').insert([
        { conversation_id: found, user_id: session.user.id },
        { conversation_id: found, user_id: contact.id },
      ])
      if (participantError) { setNotice(participantError.message); return }
    }
    await loadConversations()
    setSelectedId(found)
    setMobileChat(true)
    setActive('Chats')
  }

  const saveAppearance = async (next) => {
    setAppearance(next)
    const { error } = await supabase.from('profiles').update({ appearance: next }).eq('id', session.user.id)
    if (error) setNotice(error.message)
  }

  const filtered = conversations.filter(c => (c.peer?.full_name || c.peer?.username || '').toLowerCase().includes(query.toLowerCase()))

  return (
    <main className={`dashboard ${appearance.mode === 'dark' ? 'dark' : ''}`} style={{
      '--glass-alpha': (appearance.transparency ?? 82) / 100,
      '--glass-blur': `${appearance.blur ?? 28}px`,
      '--chat-wallpaper': appearance.wallpaper ? `url("${appearance.wallpaper}")` : THEMES[appearance.theme] || THEMES['Aurora Blue'],
    }}>
      <Background appearance={appearance} />
      <FloatingNav active={active} setActive={setActive} />
      <section className={`glass app-shell ${mobileChat ? 'mobile-chat-open' : ''}`}>
        <aside className="sidebar">
          <header className="sidebar-header">
            <Logo small />
            <button className="icon-button" onClick={() => setActive('Contacts')}><Plus size={19} /></button>
          </header>
          <div className="search-box"><Search size={17} /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search conversations" /></div>
          <div className="conversation-list">
            {filtered.map(conversation => (
              <motion.button key={conversation.id} className={`conversation ${selectedId === conversation.id ? 'selected' : ''}`} onClick={() => { setSelectedId(conversation.id); setMobileChat(true) }} whileTap={{ scale: 0.98 }}>
                <Avatar profile={conversation.peer} />
                <div className="conversation-copy">
                  <div className="conversation-name"><strong>{conversation.peer?.full_name || conversation.peer?.username || 'Unknown user'}</strong>{conversation.peer?.is_online && <span className="online-dot" />}</div>
                  <span>{conversation.last_message_preview || 'Start a conversation'}</span>
                </div>
                {conversation.unread_count > 0 && <b className="unread">{conversation.unread_count}</b>}
              </motion.button>
            ))}
            {!filtered.length && (
              <div className="empty-list"><MessageCircle size={28} /><p>No conversations yet</p><button onClick={() => setActive('Contacts')}>Find someone</button></div>
            )}
          </div>
        </aside>
        <section className="chat-area">
          {active !== 'Chats' ? (
            <ViewPanel active={active} setActive={setActive} profile={profile} setProfile={setProfile} session={session}
              contactQuery={contactQuery} searchContacts={searchContacts} contacts={contacts} startConversation={startConversation}
              appearance={appearance} saveAppearance={saveAppearance} />
          ) : selected ? (
            <>
              <header className="chat-header">
                <button className="icon-button mobile-back" onClick={() => setMobileChat(false)}><ChevronLeft size={20} /></button>
                <Avatar profile={selected.peer} />
                <div><strong>{selected.peer?.full_name || selected.peer?.username}</strong><span>{typing ? 'typing…' : selected.peer?.is_online ? 'Online' : selected.peer?.last_seen ? `Last seen ${new Date(selected.peer.last_seen).toLocaleString()}` : 'Offline'}</span></div>
              </header>
              <div className="messages" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); uploadImage(e.dataTransfer.files[0]) }}>
                {messages.map(item => (
                  <motion.div key={item.id} className={`message-row ${item.sender_id === session.user.id ? 'sent' : 'received'}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                    <div className="message-bubble">
                      {item.image_url && <img src={item.image_url} alt="Shared attachment" onClick={() => setImagePreview({ url: item.image_url, name: 'Image' })} />}
                      {item.content && <p>{item.content}</p>}
                      <div className="message-meta"><span>{new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>{item.sender_id === session.user.id && <CheckCheck size={14} />}</div>
                      {item.sender_id === session.user.id && <button className="delete-message" onClick={() => deleteMessage(item.id)} title="Delete message"><Trash2 size={13} /></button>}
                    </div>
                  </motion.div>
                ))}
                <div ref={listEnd} />
              </div>
              {imagePreview && !imagePreview.name?.includes?.('Image') && (
                <div className="image-preview">
                  <img src={imagePreview.url} alt="Preview" />
                  <button className="icon-button" onClick={() => setImagePreview(null)}><X size={16} /></button>
                  <span>{uploading ? 'Uploading…' : 'Ready to send'}</span>
                </div>
              )}
              <form className="composer" onSubmit={sendMessage}>
                <input ref={fileInput} type="file" accept="image/*" hidden onChange={e => uploadImage(e.target.files[0])} />
                <button type="button" className="icon-button" onClick={() => fileInput.current?.click()}><ImageIcon size={19} /></button>
                <button type="button" className="icon-button" onClick={() => setEmojiOpen(open => !open)}><Smile size={19} /></button>
                {emojiOpen && <div className="emoji-picker">{['😀','😂','🥰','😊','👍','🎉','❤️','🔥','✨','🙌'].map(emoji => <button type="button" key={emoji} onClick={() => { setMessage(value => value + emoji); setEmojiOpen(false) }}>{emoji}</button>)}</div>}
                <input value={message} onChange={e => { setMessage(e.target.value); typingChannel.current?.send({ type: 'broadcast', event: 'typing', payload: { user_id: session.user.id } }) }} placeholder="Write a message…" />
                <motion.button type="submit" className="send-button" whileTap={{ scale: 0.9 }} disabled={(!message.trim() && !imagePreview) || uploading}><Send size={18} /></motion.button>
              </form>
            </>
          ) : (
            <div className="chat-empty"><div className="empty-mark"><img src={LOGO_SRC} alt="" /></div><h2>Your conversations</h2><p>Select a conversation or find someone new.</p></div>
          )}
        </section>
      </section>
      <AnimatePresence>{notice && <motion.div className="toast" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }}>{notice}<button onClick={() => setNotice('')}><X size={14} /></button></motion.div>}</AnimatePresence>
      <AnimatePresence>{imagePreview?.name === 'Image' && (
        <motion.div className="image-modal" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setImagePreview(null)}>
          <motion.img src={imagePreview.url} alt="Full size" initial={{ scale: 0.9 }} animate={{ scale: 1 }} onClick={e => e.stopPropagation()} />
          <a href={imagePreview.url} download target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()}><Download size={18} /></a>
        </motion.div>
      )}</AnimatePresence>
    </main>
  )
}

function Avatar({ profile, size = '' }) {
  return (
    <div className={`avatar ${size}`}>
      {profile?.avatar_url ? <img src={profile.avatar_url} alt="" /> : <span>{(profile?.full_name || profile?.username || 'C').slice(0, 1).toUpperCase()}</span>}
      {profile?.is_online && <i />}
    </div>
  )
}

function ViewPanel({ active, setActive, profile, setProfile, session, contactQuery, searchContacts, contacts, startConversation, appearance, saveAppearance }) {
  const [name, setName] = useState(profile?.full_name || '')
  const [username, setUsername] = useState(profile?.username || '')
  const [bio, setBio] = useState(profile?.bio || '')
  const [password, setPassword] = useState('')
  const [notice, setNotice] = useState('')
  const avatarInput = useRef(null)
  const currentProfile = profile || {}

  useEffect(() => {
    setName(profile?.full_name || '')
    setUsername(profile?.username || '')
    setBio(profile?.bio || '')
  }, [profile?.id])

  const uploadAvatar = async (file) => {
    if (!file) return
    try {
      const path = `${session.user.id}/avatar-${crypto.randomUUID()}`
      const { error } = await supabase.storage.from('avatars').upload(path, file, { upsert: true })
      if (error) throw error
      const { data } = supabase.storage.from('avatars').getPublicUrl(path)
      const { data: savedProfile, error: updateError } = await supabase.from('profiles')
        .upsert({ ...currentProfile, id: session.user.id, avatar_url: data.publicUrl })
        .select()
        .single()
      if (updateError) throw updateError
      setProfile(savedProfile)
    } catch (error) {
      setNotice(error.message)
    }
  }

  const saveProfile = async (event) => {
    event.preventDefault()
    if (!name.trim() || !/^[a-zA-Z0-9_]{3,24}$/.test(username.trim())) {
      setNotice('Enter a display name and a username with 3–24 letters, numbers or underscores.')
      return
    }
    try {
      const { data, error } = await supabase.from('profiles')
        .upsert({ ...currentProfile, id: session.user.id, full_name: name.trim(), username: username.trim(), bio: bio.trim() })
        .select()
        .single()
      if (error) throw error
      setProfile(data)
      setNotice('Profile saved.')
    } catch (error) {
      setNotice(error.message)
    }
  }

  const changePassword = async () => {
    if (password.length < 8) { setNotice('Password must be at least 8 characters.'); return }
    const { error } = await supabase.auth.updateUser({ password })
    setNotice(error ? error.message : 'Password updated.')
    if (!error) setPassword('')
  }

  if (active === 'Contacts') {
    return (
      <div className="panel-view">
        <header className="panel-header"><div><span>Discover</span><h2>Contacts</h2></div></header>
        <div className="panel-search"><Search size={18} /><input value={contactQuery} onChange={e => searchContacts(e.target.value)} placeholder="Search by name or username" /></div>
        <div className="contact-grid">
          {contacts.map(contact => (
            <motion.button key={contact.id} className="glass contact-card" onClick={() => startConversation(contact)} whileHover={{ y: -3 }}>
              <Avatar profile={contact} /><div><strong>{contact.full_name || contact.username}</strong><span>@{contact.username}</span></div><Plus size={18} />
            </motion.button>
          ))}
        </div>
        {!contacts.length && <div className="panel-empty"><Users size={34} /><p>Search for a registered ChatBox user.</p></div>}
      </div>
    )
  }

  if (active === 'Appearance') {
    const update = (key, value) => saveAppearance({ ...appearance, [key]: value })
    const uploadWallpaper = async (file) => {
      if (!file) return
      try {
        const path = `${session.user.id}/${crypto.randomUUID()}-${file.name}`
        const { error } = await supabase.storage.from('wallpapers').upload(path, file)
        if (error) throw error
        const { data, error: signedUrlError } = await supabase.storage.from('wallpapers').createSignedUrl(path, 60 * 60 * 24 * 365)
        if (signedUrlError) throw signedUrlError
        if (data?.signedUrl) update('wallpaper', data.signedUrl)
      } catch (error) {
        setNotice(error.message)
      }
    }
    return (
      <div className="panel-view scroll-panel">
        <header className="panel-header"><div><span>Personalize</span><h2>Appearance</h2></div></header>
        {notice && <div className="notice">{notice}</div>}
        <h3>Wallpaper themes</h3>
        <div className="theme-grid">
          {Object.entries(THEMES).map(([name, gradient]) => (
            <button key={name} className={`theme-card ${appearance.theme === name ? 'selected' : ''}`} onClick={() => update('theme', name)}>
              <span style={{ background: gradient }} /><strong>{name}</strong>
            </button>
          ))}
        </div>
        <div className="appearance-actions">
          <label className="glass action-card"><input type="file" accept="image/*" hidden onChange={e => uploadWallpaper(e.target.files[0])} /><ImageIcon size={20} /><span>Upload wallpaper</span></label>
          <button className="glass action-card" onClick={() => update('wallpaper', null)}><X size={20} /><span>Clear custom wallpaper</span></button>
        </div>
        <div className="controls-grid">
          <label><span>Glass blur <b>{appearance.blur ?? 28}px</b></span><input type="range" min="8" max="50" value={appearance.blur ?? 28} onChange={e => update('blur', Number(e.target.value))} /></label>
          <label><span>Glass transparency <b>{appearance.transparency ?? 82}%</b></span><input type="range" min="40" max="95" value={appearance.transparency ?? 82} onChange={e => update('transparency', Number(e.target.value))} /></label>
          <label><span>Brightness <b>{appearance.brightness ?? 100}%</b></span><input type="range" min="60" max="120" value={appearance.brightness ?? 100} onChange={e => update('brightness', Number(e.target.value))} /></label>
          <div className="mode-switch"><span>Mode</span><button className={appearance.mode === 'light' ? 'selected' : ''} onClick={() => update('mode', 'light')}><Sun size={17} />Light</button><button className={appearance.mode === 'dark' ? 'selected' : ''} onClick={() => update('mode', 'dark')}><Moon size={17} />Dark</button></div>
        </div>
        <button className="secondary-button" onClick={() => saveAppearance({ theme: 'Aurora Blue', brightness: 100, blur: 28, transparency: 82, mode: 'light', wallpaper: null })}>Reset to default</button>
      </div>
    )
  }

  if (active === 'Profile') {
    return (
      <div className="panel-view scroll-panel">
        <header className="panel-header"><div><span>Account</span><h2>Profile</h2></div></header>
        <div className="profile-hero"><Avatar profile={{ ...currentProfile, full_name: name, username, avatar_url: currentProfile.avatar_url }} size="large" /><button className="icon-button" onClick={() => avatarInput.current?.click()}><ImageIcon size={18} /></button><input ref={avatarInput} type="file" accept="image/*" hidden onChange={e => uploadAvatar(e.target.files[0])} /></div>
        {notice && <div className="notice">{notice}</div>}
        <form className="profile-form" onSubmit={saveProfile}>
          <label>Display name<input value={name} onChange={e => setName(e.target.value)} /></label>
          <label>Username<input value={username} onChange={e => setUsername(e.target.value)} /></label>
          <label>Bio<textarea value={bio} onChange={e => setBio(e.target.value)} maxLength={160} /></label>
          <button className="primary-button" type="submit">Save profile</button>
        </form>
      </div>
    )
  }

  return (
    <div className="panel-view scroll-panel">
      <header className="panel-header"><div><span>Preferences</span><h2>Settings</h2></div></header>
      {notice && <div className="notice">{notice}</div>}
      <div className="settings-section">
        <h3>Security</h3>
        <label className="password-change"><span>New password</span><div><input type="password" value={password} onChange={e => setPassword(e.target.value)} /><button onClick={changePassword}>Update</button></div></label>
      </div>
      <div className="settings-section">
        <h3>Account</h3>
        <button className="danger-button" onClick={async () => { await supabase.auth.signOut(); setActive('Chats') }}><LogOut size={17} />Log out</button>
      </div>
    </div>
  )
}

export default function App() {
  const [loading, setLoading] = useState(true)
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [authMode, setAuthMode] = useState('login')
  const [statusMessage, setStatusMessage] = useState('')

  useEffect(() => {
    if (!isSupabaseConfigured) { setLoading(false); return }
    let active = true
    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (event === 'PASSWORD_RECOVERY') {
        setAuthMode('reset')
      }
      setSession(nextSession)
    })
    const restoreSession = async () => {
      try {
        const { data, error } = await supabase.auth.getSession()
        if (error) throw error
        if (active) setSession(data.session)
      } catch (error) {
        if (active) setStatusMessage(`Could not restore your sign-in session: ${error.message}`)
      } finally {
        if (active) setLoading(false)
      }
    }
    restoreSession()
    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured) return
    if (!session) { setProfile(null); return }
    let active = true
    supabase.from('profiles').select('*').eq('id', session.user.id).maybeSingle()
      .then(({ data, error }) => {
        if (!active) return
        if (error) setStatusMessage(`Could not load your profile: ${error.message}`)
        else setProfile(data)
      })
      .catch(error => {
        if (active) setStatusMessage(`Could not load your profile: ${error.message}`)
      })
    return () => { active = false }
  }, [session?.user?.id])

  const login = async (email, password) => {
    if (!isSupabaseConfigured) throw new Error('Connect Supabase to enable account access.')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
  }

  return (
    <AnimatePresence mode="wait">
      {loading && isSupabaseConfigured ? <Loading key="loading" /> : authMode === 'reset' ? <AuthPage key="reset" mode="reset" setMode={setAuthMode} onLogin={login} statusMessage={statusMessage} /> : !session ? <AuthPage key="auth" mode={authMode} setMode={setAuthMode} onLogin={login} statusMessage={statusMessage} /> : <Dashboard key="dashboard" session={session} profile={profile} setProfile={setProfile} statusMessage={statusMessage} />}
    </AnimatePresence>
  )
}
