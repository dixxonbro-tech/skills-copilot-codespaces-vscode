'use client';

import { motion } from "framer-motion";
import { useState } from "react";
import { Calendar as CalendarIcon, Users, Heart, MessageSquare, ArrowRight, Sparkles, CheckCircle } from "lucide-react";

const eventTypes = [
  "Wedding",
  "Corporate Event",
  "Birthday Party",
  "Anniversary",
  "Quinceañera",
  "Baby Shower",
  "Retirement Party",
  "Other"
];

export default function BookingLeadCapture() {
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    eventType: "",
    guestCount: "",
    eventDate: "",
    visionNotes: ""
  });
  const [isSubmitted, setIsSubmitted] = useState(false);

  const [currentMonth, setCurrentMonth] = useState(new Date());
  const daysInMonth = new Date(
    currentMonth.getFullYear(),
    currentMonth.getMonth() + 1,
    0
  ).getDate();
  const firstDayOfMonth = new Date(
    currentMonth.getFullYear(),
    currentMonth.getMonth(),
    1
  ).getDay();

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const handleDateSelect = (day: number) => {
    const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
    setSelectedDate(date);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitted(true);
  };

  const isFormValid = selectedDate && formData.name && formData.email && formData.eventType && formData.guestCount;

  const previousMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1));
  };

  const nextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1));
  };

  if (isSubmitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#121212] via-[#1a1a1a] to-[#0d0d0d] flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-lg w-full text-center"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: "spring" }}
            className="w-20 h-20 bg-zen-purple rounded-full flex items-center justify-center mx-auto mb-6 shadow-2xl shadow-purple-500/50"
          >
            <CheckCircle className="w-12 h-12 text-white" />
          </motion.div>

          <h1 className="text-3xl text-white mb-4 font-bold tracking-tight">
            We Can't Wait to Meet You!
          </h1>
          <p className="text-zen-muted mb-8 leading-relaxed">
            Your consultation has been scheduled for{" "}
            <strong className="text-white">{selectedDate?.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</strong>.
            Check your email for confirmation and next steps.
          </p>

          <div className="p-6 bg-zen-card rounded-2xl border border-zen-purple/20">
            <Sparkles className="w-8 h-8 text-zen-purple mx-auto mb-3" />
            <p className="text-sm text-white/80">
              In the meantime, our AI is already analyzing your vision to prepare personalized recommendations
              for your consultation.
            </p>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#121212] via-[#1a1a1a] to-[#0d0d0d]">
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-zen-emerald/5 to-transparent pointer-events-none" />

        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative max-w-6xl mx-auto px-8 py-24 text-center"
        >
          <motion.div
            initial={{ scale: 0, rotate: -45 }}
            animate={{ scale: 1, rotate: 12 }}
            transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
            className="inline-block mb-10"
          >
            <div className="w-24 h-24 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-[2rem] flex items-center justify-center mx-auto shadow-2xl shadow-purple-500/30">
              <Sparkles className="w-12 h-12 text-white" />
            </div>
          </motion.div>

          <h1 className="text-6xl md:text-8xl font-black text-white mb-8 tracking-tighter leading-[0.85]">
            Design Your<br />
            <span className="text-purple-500">Masterpiece.</span>
          </h1>

          <p className="text-xl text-zinc-500 max-w-2xl mx-auto leading-relaxed font-medium">
            Step into the future of event coordination. Book a discovery call to see how 
            our AI-powered systems orchestrate perfection.
          </p>
        </motion.div>
      </div>

      <div className="max-w-6xl mx-auto px-6 pb-20">
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
            >
              <div className="bg-zen-card rounded-2xl p-6 border border-white/10">
                <div className="flex items-center gap-2 mb-6">
                  <CalendarIcon className="w-5 h-5 text-zen-purple" />
                  <h2 className="text-lg text-white">Choose Your Consultation Date</h2>
                </div>

                <div className="flex items-center justify-between mb-4">
                  <button
                    type="button"
                    onClick={previousMonth}
                    className="px-3 py-2 hover:bg-white/5 rounded-lg transition-colors text-white"
                  >
                    ←
                  </button>
                  <h3 className="text-white font-medium">
                    {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
                  </h3>
                  <button
                    type="button"
                    onClick={nextMonth}
                    className="px-3 py-2 hover:bg-white/5 rounded-lg transition-colors text-white"
                  >
                    →
                  </button>
                </div>

                <div className="grid grid-cols-7 gap-2">
                  {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day) => (
                    <div key={day} className="text-center text-[10px] text-zinc-600 font-black uppercase py-2">
                      {day}
                    </div>
                  ))}

                  {Array.from({ length: firstDayOfMonth }).map((_, i) => (
                    <div key={`empty-${i}`} />
                  ))}

                  {Array.from({ length: daysInMonth }).map((_, i) => {
                    const day = i + 1;
                    const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
                    const isSelected = selectedDate?.toDateString() === date.toDateString();
                    const isPast = date < new Date(new Date().setHours(0, 0, 0, 0));

                    return (
                      <motion.button
                        key={day}
                        type="button"
                        whileHover={{ scale: isPast ? 1 : 1.1 }}
                        whileTap={{ scale: isPast ? 1 : 0.9 }}
                        onClick={() => !isPast && handleDateSelect(day)}
                        disabled={isPast}
                        className={`
                          aspect-square rounded-xl text-sm font-bold transition-all
                          ${isPast
                            ? "text-zinc-800 cursor-not-allowed"
                            : isSelected
                            ? "bg-purple-600 text-white shadow-xl shadow-purple-600/40 scale-110 z-10"
                            : "text-zinc-400 hover:bg-white/5 hover:text-white"
                          }
                        `}
                      >
                        {day}
                      </motion.button>
                    );
                  })}
                </div>

                {selectedDate && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-4 p-3 bg-zen-purple/10 rounded-lg border border-zen-purple/20"
                  >
                    <p className="text-sm text-zen-purple text-center">
                      Selected: {selectedDate.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
                    </p>
                  </motion.div>
                )}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
              className="space-y-6"
            >
              <div className="bg-zen-card rounded-2xl p-6 border border-white/10">
                <h2 className="text-lg text-white mb-4">Your Information</h2>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm text-zen-muted mb-1">Full Name</label>
                    <input
                      type="text"
                      className="w-full bg-[#121212] border border-white/10 rounded-lg px-4 py-2 text-white placeholder:text-white/30 focus:outline-none focus:border-zen-purple focus:ring-1 focus:ring-zen-purple"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="Sarah Miller"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-zen-muted mb-1">Email Address</label>
                    <input
                      type="email"
                      className="w-full bg-[#121212] border border-white/10 rounded-lg px-4 py-2 text-white placeholder:text-white/30 focus:outline-none focus:border-zen-purple focus:ring-1 focus:ring-zen-purple"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="sarah@example.com"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-zen-muted mb-1">Phone Number</label>
                    <input
                      type="tel"
                      className="w-full bg-[#121212] border border-white/10 rounded-lg px-4 py-2 text-white placeholder:text-white/30 focus:outline-none focus:border-zen-purple focus:ring-1 focus:ring-zen-purple"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="(555) 123-4567"
                    />
                  </div>
                </div>
              </div>

              <div className="bg-zen-card rounded-2xl p-6 border border-white/10">
                <div className="flex items-center gap-2 mb-4">
                  <Heart className="w-5 h-5 text-zen-purple" />
                  <h2 className="text-lg text-white">Event Details</h2>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm text-zen-muted mb-2">Event Type</label>
                    <div className="grid grid-cols-2 gap-2">
                      {eventTypes.map((type) => (
                        <button
                          key={type}
                          type="button"
                          onClick={() => setFormData({ ...formData, eventType: type })}
                          className={`
                            px-4 py-2 rounded-lg text-sm transition-all
                            ${formData.eventType === type
                              ? "bg-zen-purple text-white shadow-lg shadow-purple-500/20"
                              : "bg-white/5 text-white hover:bg-white/10"
                            }
                          `}
                        >
                          {type}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="block text-sm text-zen-muted mb-1">Estimated Guest Count</label>
                    <div className="flex items-center gap-2">
                      <Users className="w-5 h-5 text-zen-muted" />
                      <input
                        type="number"
                        className="flex-1 bg-[#121212] border border-white/10 rounded-lg px-4 py-2 text-white placeholder:text-white/30 focus:outline-none focus:border-zen-purple focus:ring-1 focus:ring-zen-purple"
                        value={formData.guestCount}
                        onChange={(e) => setFormData({ ...formData, guestCount: e.target.value })}
                        placeholder="e.g. 150"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm text-zen-muted mb-1">Planned Event Date (Approximate)</label>
                    <input
                      type="date"
                      className="w-full bg-[#121212] border border-white/10 rounded-lg px-4 py-2 text-white placeholder:text-white/30 focus:outline-none focus:border-zen-purple focus:ring-1 focus:ring-zen-purple"
                      value={formData.eventDate}
                      onChange={(e) => setFormData({ ...formData, eventDate: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <div className="bg-zen-card rounded-2xl p-6 border border-white/10">
                <div className="flex items-center gap-2 mb-4">
                  <MessageSquare className="w-5 h-5 text-zen-purple" />
                  <h2 className="text-lg text-white">Share Your Vision</h2>
                </div>

                <textarea
                  value={formData.visionNotes}
                  onChange={(e) => setFormData({ ...formData, visionNotes: e.target.value })}
                  placeholder="Tell us about your dream event... What's the vibe? Any specific must-haves? Color themes? We'd love to hear your ideas!"
                  className="w-full min-h-[120px] px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white text-sm placeholder:text-white/30 focus:border-zen-purple focus:outline-none focus:ring-1 focus:ring-zen-purple resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={!isFormValid}
                className="
                  w-full py-5 text-xs font-black uppercase tracking-[0.2em] flex items-center justify-center gap-3
                  bg-white text-black rounded-2xl
                  shadow-2xl shadow-white/5
                  hover:bg-purple-600 hover:text-white hover:shadow-purple-600/30
                  disabled:opacity-20 disabled:cursor-not-allowed
                  transition-all duration-500
                "
              >
                Initiate Consultation
                <ArrowRight className="w-4 h-4" />
              </button>

              <p className="text-xs text-center text-zen-muted">
                No commitment required. Free 30-minute discovery call.
              </p>
            </motion.div>
          </div>
        </form>
      </div>
    </div>
  );
}
