"use client";

import { useState } from "react";

export default function ContactPage() {
  const [submitted, setSubmitted] = useState(false);

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-6 py-14">
      <div className="text-center mb-10">
        <span className="text-xs font-bold text-secondary uppercase tracking-wider block mb-2">
          Admissions Advisory
        </span>
        <h1 className="font-serif text-3xl md:text-5xl text-primary font-bold">
          Connect with ProEduServ Academic Desk
        </h1>
        <p className="text-sm md:text-base text-on-surface-variant mt-2">
          Get 100% free guidance on school admissions, cutoffs, fee waiver eligibility and campus visits.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="space-y-4">
          <div className="p-5 rounded-2xl bg-surface-container-low border border-primary-container/10">
            <span className="material-symbols-outlined text-secondary text-2xl mb-2">call</span>
            <h3 className="font-bold text-sm text-primary">Academic Helpline</h3>
            <p className="text-xs text-on-surface-variant mt-1">1800-202-EDU (Toll Free)</p>
            <p className="text-xs text-on-surface-variant">+91 20 2811 6000</p>
          </div>
          <div className="p-5 rounded-2xl bg-surface-container-low border border-primary-container/10">
            <span className="material-symbols-outlined text-primary text-2xl mb-2">mail</span>
            <h3 className="font-bold text-sm text-primary">Email Support</h3>
            <p className="text-xs text-on-surface-variant mt-1">admissions@proeduserv.com</p>
            <p className="text-xs text-on-surface-variant">counselor@proeduserv.com</p>
          </div>
          <div className="p-5 rounded-2xl bg-surface-container-low border border-primary-container/10">
            <span className="material-symbols-outlined text-secondary-container text-2xl mb-2">schedule</span>
            <h3 className="font-bold text-sm text-primary">Office Hours</h3>
            <p className="text-xs text-on-surface-variant mt-1">Mon – Sat: 9:00 AM – 7:30 PM</p>
            <p className="text-xs text-on-surface-variant">Sun: 10:00 AM – 2:00 PM</p>
          </div>
        </div>

        <div className="md:col-span-2 bg-surface-container-lowest p-6 md:p-8 rounded-2xl shadow-sm border border-primary-container/10">
          {submitted ? (
            <div className="py-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-secondary text-on-secondary flex items-center justify-center mx-auto">
                <span className="material-symbols-outlined text-2xl">check</span>
              </div>
              <h3 className="font-serif text-2xl font-bold text-primary">Message Received!</h3>
              <p className="text-xs text-on-surface-variant max-w-sm mx-auto">
                Our academic counseling directorate has received your details and will call you back within 2 hours.
              </p>
            </div>
          ) : (
            <form onSubmit={(e) => { e.preventDefault(); setSubmitted(true); }} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-on-surface mb-1">Student / Parent Name *</label>
                  <input required type="text" placeholder="Full name" className="w-full px-3 py-2 rounded-xl bg-surface-container-low text-xs border border-primary-container/15 focus:outline-none focus:ring-2 focus:ring-primary" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-on-surface mb-1">Phone Number (+91) *</label>
                  <input required type="tel" pattern="[0-9]{10}" placeholder="10-digit mobile" className="w-full px-3 py-2 rounded-xl bg-surface-container-low text-xs border border-primary-container/15 focus:outline-none focus:ring-2 focus:ring-primary" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-on-surface mb-1">Email Address *</label>
                <input required type="email" placeholder="email@domain.com" className="w-full px-3 py-2 rounded-xl bg-surface-container-low text-xs border border-primary-container/15 focus:outline-none focus:ring-2 focus:ring-primary" />
              </div>
              <div>
                <label className="block text-xs font-bold text-on-surface mb-1">Interested Sector</label>
                <select className="w-full px-3 py-2 rounded-xl bg-surface-container-low text-xs border border-primary-container/15 focus:outline-none focus:ring-2 focus:ring-primary">
                  <option>Boarding Schools (Residential)</option>
                  <option>Management Colleges (MBA/PGDM)</option>
                  <option>Engineering Colleges (B.Tech)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-on-surface mb-1">How can we help you?</label>
                <textarea rows={3} placeholder="Ask about fee structures, admission criteria, or cutoffs..." className="w-full p-3 rounded-xl bg-surface-container-low text-xs border border-primary-container/15 focus:outline-none focus:ring-2 focus:ring-primary" />
              </div>
              <button type="submit" className="w-full py-3 rounded-xl bg-primary-container hover:bg-primary text-on-primary font-bold text-xs shadow-md transition-all">
                Submit Consultation Request
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
