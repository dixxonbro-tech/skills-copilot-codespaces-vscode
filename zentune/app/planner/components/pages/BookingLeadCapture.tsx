import { motion } from "framer-motion";
import { useState } from "react";
import { Calendar as CalendarIcon, Users, Heart, MessageSquare, ArrowRight, Sparkles, CheckCircle } from "lucide-react";
import { Button } from "../atoms/Button";
import { Input } from "../atoms/Input";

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

export function BookingLeadCapture() {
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

  // Simple calendar generation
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
    // Here you would send the form data to your backend
    console.log("Form submitted:", { ...formData, consultationDate: selectedDate });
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
            className="w-20 h-20 bg-[var(--purple)] rounded-full flex items-center justify-center mx-auto mb-6 shadow-2xl shadow-purple-500/50"
          >
            <CheckCircle className="w-12 h-12 text-white" />
          </motion.div>

          <h1 className="text-3xl text-white mb-4" style={{ fontFamily: "var(--font-display)" }}>
            We Can't Wait to Meet You!
          </h1>
          <p className="text-[var(--foreground-secondary)] mb-8 leading-relaxed">
            Your consultation has been scheduled for{" "}
            <strong className="text-white">{selectedDate?.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</strong>.
            Check your email for confirmation and next steps.
          </p>

          <div className="p-6 bg-[#1E1E1E] rounded-2xl border border-[var(--purple)]/20">
            <Sparkles className="w-8 h-8 text-[var(--purple)] mx-auto mb-3" />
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
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-[var(--emerald)]/5 to-transparent" />

        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative max-w-6xl mx-auto px-6 py-16 text-center"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: "spring" }}
            className="inline-block mb-6"
          >
            <div className="w-16 h-16 bg-gradient-to-br from-[var(--purple)] to-[var(--purple-dark)] rounded-2xl flex items-center justify-center mx-auto rotate-12">
              <Sparkles className="w-8 h-8 text-white -rotate-12" />
            </div>
          </motion.div>

          <h1 className="text-5xl md:text-6xl text-white mb-6" style={{ fontFamily: "var(--font-display)" }}>
            Let's Create Something
            <br />
            <span className="text-[var(--purple)]">Unforgettable</span>
          </h1>

          <p className="text-xl text-[var(--foreground-secondary)] max-w-2xl mx-auto leading-relaxed">
            Book a free consultation and discover how our AI-powered event coordination
            brings your vision to life with precision and elegance.
          </p>
        </motion.div>
      </div>

      {/* Main Form */}
      <div className="max-w-6xl mx-auto px-6 pb-20">
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Left: Calendar */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
            >
              <div className="bg-[#1E1E1E] rounded-2xl p-6 border border-white/10">
                <div className="flex items-center gap-2 mb-6">
                  <CalendarIcon className="w-5 h-5 text-[var(--purple)]" />
                  <h2 className="text-lg text-white">Choose Your Consultation Date</h2>
                </div>

                {/* Calendar Header */}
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

                {/* Calendar Grid */}
                <div className="grid grid-cols-7 gap-2">
                  {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day) => (
                    <div key={day} className="text-center text-xs text-[var(--foreground-secondary)] font-medium py-2">
                      {day}
                    </div>
                  ))}

                  {/* Empty cells for offset */}
                  {Array.from({ length: firstDayOfMonth }).map((_, i) => (
                    <div key={`empty-${i}`} />
                  ))}

                  {/* Calendar days */}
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
                        whileTap={{ scale: isPast ? 1 : 0.95 }}
                        onClick={() => !isPast && handleDateSelect(day)}
                        disabled={isPast}
                        className={`
                          aspect-square rounded-lg text-sm transition-all
                          ${isPast
                            ? "text-white/20 cursor-not-allowed"
                            : isSelected
                            ? "bg-[var(--purple)] text-white shadow-lg shadow-purple-500/30"
                            : "text-white hover:bg-white/10"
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
                    className="mt-4 p-3 bg-[var(--purple)]/10 rounded-lg border border-[var(--purple)]/20"
                  >
                    <p className="text-sm text-[var(--purple)] text-center">
                      Selected: {selectedDate.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
                    </p>
                  </motion.div>
                )}
              </div>
            </motion.div>

            {/* Right: Form Fields */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
              className="space-y-6"
            >
              {/* Contact Info */}
              <div className="bg-[#1E1E1E] rounded-2xl p-6 border border-white/10">
                <h2 className="text-lg text-white mb-4">Your Information</h2>

                <div className="space-y-4">
                  <Input
                    label="Full Name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Sarah Miller"
                    required
                  />

                  <Input
                    label="Email Address"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="sarah@example.com"
                    required
                  />

                  <Input
                    label="Phone Number"
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="(555) 123-4567"
                  />
                </div>
              </div>

              {/* Event Details */}
              <div className="bg-[#1E1E1E] rounded-2xl p-6 border border-white/10">
                <div className="flex items-center gap-2 mb-4">
                  <Heart className="w-5 h-5 text-[var(--purple)]" />
                  <h2 className="text-lg text-white">Event Details</h2>
                </div>

                <div className="space-y-4">
                  {/* Event Type */}
                  <div>
                    <label className="block text-sm text-[var(--foreground-secondary)] mb-2">
                      Event Type
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {eventTypes.map((type) => (
                        <button
                          key={type}
                          type="button"
                          onClick={() => setFormData({ ...formData, eventType: type })}
                          className={`
                            px-4 py-2 rounded-lg text-sm transition-all
                            ${formData.eventType === type
                              ? "bg-[var(--purple)] text-white shadow-lg shadow-purple-500/20"
                              : "bg-white/5 text-white hover:bg-white/10"
                            }
                          `}
                        >
                          {type}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Guest Count */}
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-[var(--foreground-secondary)]" />
                    <Input
                      label=""
                      type="number"
                      value={formData.guestCount}
                      onChange={(e) => setFormData({ ...formData, guestCount: e.target.value })}
                      placeholder="Estimated Guest Count"
                      required
                      className="flex-1"
                    />
                  </div>

                  {/* Event Date */}
                  <Input
                    label="Planned Event Date (Approximate)"
                    type="date"
                    value={formData.eventDate}
                    onChange={(e) => setFormData({ ...formData, eventDate: e.target.value })}
                  />
                </div>
              </div>

              {/* Vision Notes */}
              <div className="bg-[#1E1E1E] rounded-2xl p-6 border border-white/10">
                <div className="flex items-center gap-2 mb-4">
                  <MessageSquare className="w-5 h-5 text-[var(--purple)]" />
                  <h2 className="text-lg text-white">Share Your Vision</h2>
                </div>

                <textarea
                  value={formData.visionNotes}
                  onChange={(e) => setFormData({ ...formData, visionNotes: e.target.value })}
                  placeholder="Tell us about your dream event... What's the vibe? Any specific must-haves? Color themes? We'd love to hear your ideas!"
                  className="w-full min-h-[120px] px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white text-sm placeholder:text-white/30 focus:border-[var(--purple)] focus:outline-none focus:ring-2 focus:ring-[var(--purple)]/20 resize-none"
                />
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={!isFormValid}
                className="
                  w-full py-4 text-lg flex items-center justify-center gap-2
                  bg-gradient-to-r from-[var(--purple)] to-[var(--purple-dark)]
                  text-white rounded-lg font-medium
                  shadow-lg shadow-purple-500/40
                  hover:shadow-purple-500/60
                  disabled:opacity-50 disabled:cursor-not-allowed
                  transition-all duration-200
                "
              >
                Request Booking
                <ArrowRight className="w-5 h-5" />
              </button>

              <p className="text-xs text-center text-[var(--foreground-secondary)]">
                No commitment required. Free 30-minute discovery call.
              </p>
            </motion.div>
          </div>
        </form>
      </div>
    </div>
  );
}
