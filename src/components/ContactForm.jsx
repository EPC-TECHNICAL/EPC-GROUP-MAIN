import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { supabase } from '../lib/supabase';

export default function ContactForm() {
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (pending) return;

    const form = event.currentTarget;
    const fields = new FormData(form);
    if (fields.get('bot-field')) {
      form.reset();
      return;
    }

    if (!supabase) {
      setFeedback({ type: 'error', message: 'We cannot receive enquiries online right now. Please call us on 9739610354.' });
      return;
    }

    setPending(true);
    setFeedback(null);
    try {
      const { error } = await supabase.from('contact_submissions').insert({
        name: String(fields.get('name') || '').trim(),
        company: String(fields.get('company') || '').trim() || null,
        email: String(fields.get('email') || '').trim().toLowerCase(),
        phone: String(fields.get('phone') || '').trim() || null,
        message: String(fields.get('message') || '').trim(),
      });
      if (error) throw error;
      form.reset();
      setFeedback({ type: 'success', message: 'Thank you. Your enquiry has been received.' });
    } catch {
      setFeedback({ type: 'error', message: 'Your enquiry could not be sent. Please try again or call us on 9739610354.' });
    } finally {
      setPending(false);
    }
  };

  return (
    <form className="contact-form" onSubmit={handleSubmit}>
      <p className="contact-form__trap" aria-hidden="true"><label>Leave empty <input name="bot-field" tabIndex={-1} autoComplete="off" /></label></p>
      <label>Name <input name="name" required minLength={2} maxLength={160} autoComplete="name" /></label>
      <label>Company <input name="company" maxLength={160} autoComplete="organization" /></label>
      <label>Email <input type="email" name="email" required maxLength={254} autoComplete="email" /></label>
      <label>Phone <input type="tel" name="phone" maxLength={40} autoComplete="tel" /></label>
      <label className="contact-form__message">What do you run, and what do you need? <textarea name="message" rows={4} required minLength={10} maxLength={5000} /></label>
      {feedback && <p className={`contact-form__feedback contact-form__feedback--${feedback.type}`} role={feedback.type === 'error' ? 'alert' : 'status'}>{feedback.message}</p>}
      <button className="button button--light" type="submit" disabled={pending}>{pending ? 'Sending…' : 'Send enquiry'} <ArrowUpRight size={18} /></button>
    </form>
  );
}
