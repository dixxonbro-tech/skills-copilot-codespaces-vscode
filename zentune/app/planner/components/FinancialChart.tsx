"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from "recharts";

// Sample financial data reflecting the strict color logic
const data = [
  { name: "Jan", actual: 4000, budgeted: 4400 },
  { name: "Feb", actual: 3000, budgeted: 3200 },
  { name: "Mar", actual: 5500, budgeted: 4800 },
  { name: "Apr", actual: 4500, budgeted: 5000 },
  { name: "May", actual: 7500, budgeted: 6800 },
];

export default function FinancialChart() {
  return (
    <div className="w-full h-72 mt-6">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
        >
          {/* Subtle grid lines that fade into the dark background */}
          <CartesianGrid strokeDasharray="3 3" stroke="#333333" vertical={false} />
          <XAxis 
            dataKey="name" 
            stroke="#A3A3A3" 
            fontSize={12} 
            tickLine={false} 
            axisLine={false} 
          />
          <YAxis 
            stroke="#A3A3A3" 
            fontSize={12} 
            tickLine={false} 
            axisLine={false} 
            tickFormatter={(value) => `$${value}`}
          />
          {/* Dark mode tooltip on hover */}
          <Tooltip 
            cursor={{ fill: '#2A2A2A' }}
            contentStyle={{ backgroundColor: '#1E1E1E', border: '1px solid #333', borderRadius: '8px', color: '#F5F5F5' }}
            itemStyle={{ fontWeight: 500 }}
          />
          <Legend wrapperStyle={{ paddingTop: '20px' }} />
          {/* Strict Zyntune Color Logic */}
          <Bar dataKey="actual" name="Actual Revenue" fill="#10B981" radius={[4, 4, 0, 0]} />
          <Bar dataKey="budgeted" name="Budgeted Projection" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
