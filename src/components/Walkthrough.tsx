/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { ListPlus, Sparkles, Flame, ChefHat } from "lucide-react";
import { motion } from "motion/react";

export default function Walkthrough() {
  const steps = [
    {
      num: "01",
      icon: <ListPlus className="h-6 w-6 text-[#c85a3c]" />,
      title: "Tell P18 what you have",
      desc: "Type or speak whatever is sitting in your fridge, freezer, or pantry cupboard. No amount is too small or too specific."
    },
    {
      num: "02",
      icon: <Sparkles className="h-6 w-6 text-[#7a8a72]" />,
      title: "Get instant recipes",
      desc: "P18's AI instantly curates 3 tailored, gourmet meal ideas complete with real appetizing photos, prep times, and full nutritional specs."
    },
    {
      num: "03",
      icon: <Flame className="h-6 w-6 text-[#4d3d37]" />,
      title: "Cook something great",
      desc: "Follow interactive cook-along guides with checkable steps. Missing items? P18 autosaves substitution tips and a smart shopping list."
    }
  ];

  return (
    <section id="walkthrough-section" className="py-20 bg-white border-b border-[#ebdcd0]">
      <div className="max-w-7xl mx-auto px-4 md:px-8">
        
        {/* Section Heading */}
        <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
          <span className="text-[10px] font-black uppercase tracking-widest text-[#c85a3c]">How it works</span>
          <h2 className="text-3xl md:text-4xl font-black text-[#4d3d37] tracking-tight">
            Dinner solved in three simple steps
          </h2>
          <p className="text-sm text-[#7a6e67] leading-relaxed">
            P18 removes decision fatigue and kitchen waste, letting you put together amazing meals with confidence in minutes.
          </p>
        </div>

        {/* 3 Step Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
          
          {/* Connector line on desktop */}
          <div className="hidden md:block absolute top-1/3 left-1/6 right-1/6 h-0.5 bg-gradient-to-r from-[#ebdcd0] via-[#ebdcd0] to-transparent -z-10"></div>

          {steps.map((step, idx) => (
            <motion.div
              key={step.num}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ delay: idx * 0.15 }}
              className="bg-[#faf6f0] p-8 rounded-3xl border border-[#ebdcd0] relative hover:shadow-lg hover:shadow-[#4d3d37]/5 transition-all duration-300"
            >
              {/* Step number badge */}
              <div className="absolute -top-4 -left-2 bg-[#ebdcd0] text-[#c85a3c] text-xs font-black px-3 py-1 rounded-full shadow-inner">
                Step {step.num}
              </div>

              {/* Icon Container */}
              <div className="bg-white p-4 rounded-2xl w-fit shadow-md border border-[#ebdcd0] mb-6">
                {step.icon}
              </div>

              {/* Content */}
              <h3 className="text-lg font-bold text-[#4d3d37] mb-3">{step.title}</h3>
              <p className="text-xs text-[#7a6e67] leading-relaxed">{step.desc}</p>
            </motion.div>
          ))}
        </div>

      </div>
    </section>
  );
}
