import React, { useState } from 'react';

export default function Calculators({ onSelectPlan }) {
  const [calcType, setCalcType] = useState('bmi');
  
  // BMI States
  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');
  const [bmiResult, setBmiResult] = useState(null);
  const [bmiCategory, setBmiCategory] = useState('');

  // Calorie States
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('male');
  const [activity, setActivity] = useState('1.2');
  const [calorieResult, setCalorieResult] = useState(null);

  const calculateBMI = (e) => {
    e.preventDefault();
    if (!weight || !height) return;
    const heightInMeters = height / 100;
    const bmi = (weight / (heightInMeters * heightInMeters)).toFixed(1);
    setBmiResult(bmi);

    if (bmi < 18.5) setBmiCategory('Underweight');
    else if (bmi >= 18.5 && bmi < 24.9) setBmiCategory('Normal weight');
    else if (bmi >= 25 && bmi < 29.9) setBmiCategory('Overweight');
    else setBmiCategory('Obese');
  };

  const calculateCalories = (e) => {
    e.preventDefault();
    if (!weight || !height || !age) return;
    // Basic BMR calculation (Mifflin-St Jeor simplified)
    let bmr = 10 * weight + 6.25 * height - 5 * age;
    bmr = gender === 'male' ? bmr + 5 : bmr - 161;
    const tdee = Math.round(bmr * parseFloat(activity));
    setCalorieResult(tdee);
  };

  return (
    <section id="calculators" className="py-20 bg-neutral-900 border-b border-neutral-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <h2 className="text-3xl sm:text-5xl font-black text-white uppercase tracking-tight mb-4">
            FITNESS <span className="text-lime-400">CALCULATORS</span>
          </h2>
          <p className="text-neutral-400 text-base sm:text-lg">
            Evaluate your key body metrics to determine your optimal path forward.
          </p>

          {/* Selector Tabs */}
          <div className="flex justify-center gap-4 mt-8">
            <button
              onClick={() => setCalcType('bmi')}
              className={`px-6 py-2.5 rounded-xl font-bold uppercase tracking-wider text-xs transition-all ${
                calcType === 'bmi'
                  ? 'bg-lime-400 text-neutral-950 shadow-lg shadow-lime-400/20'
                  : 'bg-neutral-950 text-neutral-300 border border-neutral-800 hover:border-neutral-700'
              }`}
            >
              BMI Calculator
            </button>
            <button
              onClick={() => setCalcType('calories')}
              className={`px-6 py-2.5 rounded-xl font-bold uppercase tracking-wider text-xs transition-all ${
                calcType === 'calories'
                  ? 'bg-lime-400 text-neutral-950 shadow-lg shadow-lime-400/20'
                  : 'bg-neutral-950 text-neutral-300 border border-neutral-800 hover:border-neutral-700'
              }`}
            >
              Calorie Calculator
            </button>
          </div>
        </div>

        {/* Calculator Card Container */}
        <div className="max-w-xl mx-auto bg-neutral-950 border border-neutral-800 rounded-3xl p-8 sm:p-10 shadow-2xl">
          
          {calcType === 'bmi' ? (
            <form onSubmit={calculateBMI} className="space-y-6">
              <h3 className="text-xl font-bold text-white uppercase tracking-wider mb-2">Body Mass Index (BMI)</h3>
              
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-2">Weight (kg)</label>
                <input
                  type="number"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  placeholder="e.g. 75"
                  className="w-full bg-neutral-900 border border-neutral-800 rounded-xl px-4 py-3 text-white focus:border-lime-400 outline-none transition-colors text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-2">Height (cm)</label>
                <input
                  type="number"
                  value={height}
                  onChange={(e) => setHeight(e.target.value)}
                  placeholder="e.g. 178"
                  className="w-full bg-neutral-900 border border-neutral-800 rounded-xl px-4 py-3 text-white focus:border-lime-400 outline-none transition-colors text-sm"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full bg-lime-400 text-neutral-950 font-bold py-3.5 rounded-xl hover:bg-lime-300 transition-colors uppercase tracking-wider text-sm"
              >
                Calculate BMI
              </button>

              {bmiResult && (
                <div className="mt-6 p-6 bg-neutral-900 border border-neutral-800 rounded-2xl text-center">
                  <p className="text-xs text-neutral-400 uppercase tracking-widest mb-1">Your Result</p>
                  <div className="text-4xl font-black text-white mb-2">{bmiResult}</div>
                  <span className="inline-block bg-neutral-950 text-lime-400 text-xs font-bold px-3 py-1 rounded-lg border border-neutral-800 uppercase tracking-wider">
                    {bmiCategory}
                  </span>
                </div>
              )}
            </form>
          ) : (
            <form onSubmit={calculateCalories} className="space-y-6">
              <h3 className="text-xl font-bold text-white uppercase tracking-wider mb-2">Daily Calorie Intake (TDEE)</h3>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-2">Age</label>
                  <input
                    type="number"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="e.g. 25"
                    className="w-full bg-neutral-900 border border-neutral-800 rounded-xl px-4 py-3 text-white focus:border-lime-400 outline-none text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-2">Gender</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full bg-neutral-900 border border-neutral-800 rounded-xl px-4 py-3 text-white focus:border-lime-400 outline-none text-sm"
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-2">Weight (kg)</label>
                  <input
                    type="number"
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    placeholder="e.g. 75"
                    className="w-full bg-neutral-900 border border-neutral-800 rounded-xl px-4 py-3 text-white focus:border-lime-400 outline-none text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-2">Height (cm)</label>
                  <input
                    type="number"
                    value={height}
                    onChange={(e) => setHeight(e.target.value)}
                    placeholder="e.g. 178"
                    className="w-full bg-neutral-900 border border-neutral-800 rounded-xl px-4 py-3 text-white focus:border-lime-400 outline-none text-sm"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-2">Activity Level</label>
                <select
                  value={activity}
                  onChange={(e) => setActivity(e.target.value)}
                  className="w-full bg-neutral-900 border border-neutral-800 rounded-xl px-4 py-3 text-white focus:border-lime-400 outline-none text-sm"
                >
                  <option value="1.2">Sedentary (little or no exercise)</option>
                  <option value="1.375">Lightly active (1-3 days/week)</option>
                  <option value="1.55">Moderately active (3-5 days/week)</option>
                  <option value="1.725">Very active (6-7 hard days/week)</option>
                </select>
              </div>

              <button
                type="submit"
                className="w-full bg-lime-400 text-neutral-950 font-bold py-3.5 rounded-xl hover:bg-lime-300 transition-colors uppercase tracking-wider text-sm"
              >
                Calculate Calories
              </button>

              {calorieResult && (
                <div className="mt-6 p-6 bg-neutral-900 border border-neutral-800 rounded-2xl text-center">
                  <p className="text-xs text-neutral-400 uppercase tracking-widest mb-1">Maintenance Calories</p>
                  <div className="text-4xl font-black text-white mb-2">{calorieResult} <span className="text-sm text-lime-400 font-normal">kcal/day</span></div>
                  <p className="text-xs text-neutral-400">Target to maintain current body weight under selected activity level.</p>
                </div>
              )}
            </form>
          )}

        </div>

      </div>
    </section>
  );
}