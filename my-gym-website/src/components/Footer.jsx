import React from 'react';

export default function Footer() {
  return (
    <footer className="bg-neutral-950 border-t border-neutral-800 text-neutral-400 pt-16 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">
          
          {/* Brand Info */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="bg-lime-400 text-neutral-950 p-2 rounded-lg font-black text-lg tracking-wider">
                PULSE
              </span>
              <span className="text-lg font-bold tracking-widest text-white">
                FITNESS
              </span>
            </div>
            <p className="text-xs leading-relaxed text-neutral-400">
              Premium fitness ecosystem designed to optimize strength, endurance, and overall body performance.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-white text-sm font-bold uppercase tracking-wider mb-4">Navigation</h4>
            <ul className="space-y-2 text-xs">
              <li><a href="#home" className="hover:text-lime-400 transition-colors">Home</a></li>
              <li><a href="#classes" className="hover:text-lime-400 transition-colors">Class Schedule</a></li>
              <li><a href="#pricing" className="hover:text-lime-400 transition-colors">Membership Plans</a></li>
              <li><a href="#calculators" className="hover:text-lime-400 transition-colors">Fitness Calculators</a></li>
              <li><a href="#trainers" className="hover:text-lime-400 transition-colors">Our Trainers</a></li>
            </ul>
          </div>

          {/* Hours */}
          <div>
            <h4 className="text-white text-sm font-bold uppercase tracking-wider mb-4">Working Hours</h4>
            <ul className="space-y-2 text-xs">
              <li className="flex justify-between"><span className="text-neutral-500">Mon - Fri:</span> <span>05:00 AM - 11:00 PM</span></li>
              <li className="flex justify-between"><span className="text-neutral-500">Saturday:</span> <span>06:00 AM - 09:00 PM</span></li>
              <li className="flex justify-between"><span className="text-neutral-500">Sunday:</span> <span>07:00 AM - 08:00 PM</span></li>
            </ul>
          </div>

          {/* Contact Details */}
          <div>
            <h4 className="text-white text-sm font-bold uppercase tracking-wider mb-4">Location & Contact</h4>
            <ul className="space-y-2 text-xs">
              <li>100 Fitness Boulevard, Suite 400</li>
              <li>New York, NY 10001</li>
              <li className="text-lime-400 font-semibold pt-2">support@pulsefitness.com</li>
              <li className="text-white font-bold">+1 (800) 555-PULSE</li>
            </ul>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-neutral-900 flex flex-col sm:flex-row items-center justify-between text-xs text-neutral-500">
          <p>© {new Date().getFullYear()} PULSE FITNESS. All rights reserved.</p>
          <div className="flex gap-6 mt-4 sm:mt-0">
            <a href="#home" className="hover:text-neutral-400">Privacy Policy</a>
            <a href="#home" className="hover:text-neutral-400">Terms of Service</a>
          </div>
        </div>
      </div>
    </footer>
  );
}