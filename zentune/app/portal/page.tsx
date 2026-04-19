'use client';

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

export default function ClientPortal() {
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
    <div className="min-h-screen bg-black text-white selection:bg-purple-500/30">
      {/* Ambient Glows */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-purple-600/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-600/10 blur-[120px] rounded-full" />
      </div>

      <div className="relative z-10">
        {/* Navigation / Brand */}
        <nav className="px-8 py-6 flex justify-between items-center border-b border-white/5 backdrop-blur-md bg-black/20 sticky top-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-purple-600 rounded-lg flex items-center justify-center font-black text-white">Z</div>
            <span className="font-bold tracking-tighter text-lg uppercase">Zyntune Portal</span>
          </div>
          <div className="text-[10px] font-black tracking-widest text-purple-400 uppercase border border-purple-500/30 px-3 py-1 rounded-full">
            Secured Access
          </div>
        </nav>

        {/* Hero Section */}
        <div className="max-w-6xl mx-auto px-8 pt-20 pb-16">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center"
          >
            <span className="text-purple-400 text-xs font-black uppercase tracking-[0.4em] mb-4 block">Event Itinerary</span>
            <h1 className="text-6xl md:text-8xl font-black tracking-tighter mb-8 leading-[0.9]">
              {eventDetails.name.split(' ').map((word, i) => (
                <span key={i} className={i % 2 === 1 ? "text-purple-500" : ""}>{word} </span>
              ))}
            </h1>
            
            <div className="flex flex-wrap items-center justify-center gap-6 md:gap-12 text-zinc-500 font-bold uppercase tracking-widest text-[10px]">
              <div className="flex items-center gap-3">
                <Calendar className="w-4 h-4 text-purple-500" />
                {eventDetails.date}
              </div>
              <div className="flex items-center gap-3">
                <MapPin className="w-4 h-4 text-purple-500" />
                {eventDetails.venue}
              </div>
              <div className="flex items-center gap-3">
                <Users className="w-4 h-4 text-purple-500" />
                {eventDetails.guestCount} GUESTS
              </div>
            </div>
          </motion.div>
        </div>

        {/* Itinerary Grid */}
        <div className="max-w-5xl mx-auto px-8 pb-32">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {milestones.map((milestone, index) => {
              const Icon = milestone.icon;
              return (
                <motion.div
                  key={milestone.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  whileHover={{ y: -5, transition: { duration: 0.2 } }}
                  className="group bg-[#0A0A0A] border border-white/5 p-8 rounded-3xl hover:border-purple-500/30 transition-all shadow-2xl"
                >
                  <div className="flex justify-between items-start mb-8">
                    <div className="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center group-hover:bg-purple-600/10 transition-colors">
                      <Icon className="w-6 h-6 text-zinc-500 group-hover:text-purple-500 transition-colors" />
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-black text-zinc-600 uppercase tracking-widest mb-1">{milestone.phase}</p>
                      <p className="text-2xl font-black font-mono text-white">{milestone.time}</p>
                    </div>
                  </div>
                  
                  <h3 className="text-2xl font-black tracking-tight mb-3 group-hover:text-purple-400 transition-colors">
                    {milestone.title}
                  </h3>
                  <p className="text-zinc-500 font-medium leading-relaxed">
                    {milestone.description}
                  </p>
                </motion.div>
              );
            })}
          </div>

          {/* Contact Bar */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1 }}
            className="mt-20 p-10 bg-gradient-to-r from-purple-600/20 to-indigo-600/20 border border-white/10 rounded-[2.5rem] flex flex-col md:flex-row items-center justify-between gap-8"
          >
            <div>
              <h4 className="text-2xl font-black tracking-tight mb-2">Need to adjust something?</h4>
              <p className="text-zinc-400 font-medium">Your dedicated coordinator is just a message away.</p>
            </div>
            <button className="px-8 py-4 bg-white text-black font-black uppercase tracking-widest text-xs rounded-full hover:bg-purple-500 hover:text-white transition-all shadow-xl active:scale-95">
              Contact Concierge
            </button>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
