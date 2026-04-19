import { useState } from "react";
import { motion } from "framer-motion";
import { Calendar, Clock, MapPin, Users, Music, Camera, Utensils } from "lucide-react";

interface EventMilestone {
  id: string;
  phase: string;
  title: string;
  time: string;
  description: string;
  icon: any;
}

export function ClientPortal() {
  const [eventDetails] = useState({
    name: "The Miller Wedding",
    date: "Saturday, October 14, 2026",
    venue: "Rosewood Manor Estate",
    guestCount: 150
  });

  const milestones: EventMilestone[] = [
    {
      id: "1",
      phase: "Ceremony",
      title: "Ceremony Begins",
      time: "4:00 PM",
      description: "Your beautiful ceremony in the garden pavilion",
      icon: Users
    },
    {
      id: "2",
      phase: "Cocktail Hour",
      title: "Cocktail Reception",
      time: "4:45 PM",
      description: "Enjoy craft cocktails and hors d'oeuvres on the terrace",
      icon: Utensils
    },
    {
      id: "3",
      phase: "Reception",
      title: "Grand Entrance",
      time: "6:00 PM",
      description: "Your entrance into the ballroom as newlyweds",
      icon: Music
    },
    {
      id: "4",
      phase: "Reception",
      title: "First Dance",
      time: "6:30 PM",
      description: "Your first dance as a married couple",
      icon: Music
    },
    {
      id: "5",
      phase: "Reception",
      title: "Dinner Service",
      time: "7:00 PM",
      description: "Three-course plated dinner service",
      icon: Utensils
    },
    {
      id: "6",
      phase: "Reception",
      title: "Golden Hour Photos",
      time: "7:45 PM",
      description: "Sunset portraits on the estate grounds",
      icon: Camera
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0a0a0a] via-[#1a0a2e] to-[#0a0a0a]">
      {/* Ambient Purple Glow */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-[var(--purple)] opacity-10 blur-[150px] rounded-full" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-[var(--purple)] opacity-10 blur-[150px] rounded-full" />
      </div>

      {/* Content */}
      <div className="relative">
        {/* Hero Header */}
        <motion.div
          initial={{ opacity: 0, y: -50 }}
          animate={{ opacity: 1, y: 0 }}
          className="pt-16 pb-12 px-8 text-center"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: "spring" }}
            className="inline-block mb-6"
          >
            <div className="w-20 h-20 bg-gradient-to-br from-[var(--purple)] to-[var(--purple-dark)] rounded-full flex items-center justify-center mx-auto">
              <Calendar className="w-10 h-10 text-white" />
            </div>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="text-5xl text-white mb-4"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {eventDetails.name}
          </motion.h1>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="flex items-center justify-center gap-8 text-[var(--foreground-secondary)]"
          >
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              <span>{eventDetails.date}</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4" />
              <span>{eventDetails.venue}</span>
            </div>
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4" />
              <span>{eventDetails.guestCount} Guests</span>
            </div>
          </motion.div>
        </motion.div>

        {/* Timeline */}
        <div className="max-w-4xl mx-auto px-8 pb-20">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="mb-12"
          >
            <h2 className="text-2xl text-white mb-2 text-center">Your Day, Perfectly Orchestrated</h2>
            <p className="text-center text-[var(--foreground-secondary)]">
              Every moment has been thoughtfully planned for your celebration
            </p>
          </motion.div>

          {/* Visual Timeline */}
          <div className="relative">
            {/* Timeline Line */}
            <div className="absolute left-8 top-0 bottom-0 w-px bg-gradient-to-b from-[var(--purple)]/50 via-[var(--purple)] to-[var(--purple)]/50" />

            {/* Milestone Cards */}
            <div className="space-y-8">
              {milestones.map((milestone, index) => {
                const Icon = milestone.icon;

                return (
                  <motion.div
                    key={milestone.id}
                    initial={{ opacity: 0, x: -50 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.6 + index * 0.1 }}
                    className="relative pl-20"
                  >
                    {/* Timeline Dot */}
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: 0.7 + index * 0.1, type: "spring" }}
                      className="absolute left-5 top-6 w-8 h-8 bg-gradient-to-br from-[var(--purple)] to-[var(--purple-dark)] rounded-full flex items-center justify-center border-4 border-[#0a0a0a]"
                    >
                      <Icon className="w-4 h-4 text-white" />
                    </motion.div>

                    {/* Card */}
                    <motion.div
                      whileHover={{ scale: 1.02, x: 4 }}
                      className="bg-gradient-to-br from-[#1a1a1a] to-[#252525] rounded-2xl p-6 border border-[var(--purple)]/20 hover:border-[var(--purple)]/40 transition-all cursor-pointer group"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <span className="text-xs text-[var(--purple)] font-medium tracking-wide uppercase">
                            {milestone.phase}
                          </span>
                          <h3 className="text-xl text-white mt-1 group-hover:text-[var(--purple)] transition-colors">
                            {milestone.title}
                          </h3>
                        </div>
                        <div className="flex items-center gap-2 text-[var(--foreground-secondary)]">
                          <Clock className="w-4 h-4" />
                          <span className="text-sm">{milestone.time}</span>
                        </div>
                      </div>
                      <p className="text-[var(--foreground-secondary)] leading-relaxed">
                        {milestone.description}
                      </p>
                    </motion.div>
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* Footer Message */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.2 }}
            className="mt-16 text-center"
          >
            <div className="inline-block px-8 py-4 bg-gradient-to-r from-[var(--purple)]/10 to-transparent border-l-4 border-[var(--purple)] rounded-r-xl">
              <p className="text-white/80 italic">
                "We're honored to bring your vision to life. Every detail has been carefully orchestrated for an unforgettable celebration."
              </p>
              <p className="text-[var(--purple)] text-sm mt-2">— Your Event Coordination Team</p>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
