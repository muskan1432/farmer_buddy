import React from 'react';
import { CheckCircle, Clock, Truck, Package, ShieldCheck, XCircle } from 'lucide-react';

const StatusTimeline = ({ currentStatus, logs }) => {
  const stages = [
    { label: 'Placed', icon: <Clock size={16} /> },
    { label: 'Confirmed', icon: <ShieldCheck size={16} /> },
    { label: 'Dispatched', icon: <Truck size={16} /> },
    { label: 'Delivered', icon: <Package size={16} /> },
  ];

  if (currentStatus === 'Cancelled') {
    const cancelLog = logs?.find(l => l.status === 'Cancelled');
    return (
      <div className="flex flex-col items-center py-4 bg-red-500/5 rounded-xl border border-red-500/10">
        <XCircle className="text-red-500 mb-2" size={32} />
        <p className="text-red-500 font-bold uppercase tracking-widest text-xs">Order Cancelled</p>
        {cancelLog && (
          <p className="text-gray-500 text-[10px] mt-1">
            {new Date(cancelLog.updated_at).toLocaleString()}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="py-4">
      <div className="relative flex justify-between">
        {/* Connection Line */}
        <div className="absolute top-4 left-0 w-full h-0.5 bg-white/5 -translate-y-1/2"></div>
        
        {stages.map((stage, idx) => {
          const log = logs?.find(l => l.status === stage.label);
          const isCompleted = !!log;
          const isCurrent = currentStatus === stage.label;
          
          // Calculate connector line
          const nextLog = logs?.find(l => l.status === stages[idx + 1]?.label);
          const hasConnector = idx < stages.length - 1;

          return (
            <div key={stage.label} className="relative z-10 flex flex-col items-center flex-1 group">
              {/* Individual Connector Segment */}
              {hasConnector && (
                <div className={`absolute top-4 left-1/2 w-full h-0.5 -translate-y-1/2 transition-all duration-700 ${
                  nextLog ? 'bg-primary' : 'bg-white/5'
                }`}></div>
              )}

              <div className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-500 border-2 ${
                isCompleted 
                  ? 'bg-primary border-primary text-white scale-110 shadow-lg shadow-primary/30' 
                  : 'bg-dark-secondary border-white/10 text-gray-600'
              } ${isCurrent ? 'animate-pulse' : ''}`}>
                {isCompleted ? <CheckCircle size={14} /> : stage.icon}
              </div>
              <div className="text-center mt-3 px-1">
                <p className={`text-[10px] font-bold uppercase tracking-tighter transition-colors ${isCompleted ? 'text-primary' : 'text-gray-600'}`}>
                  {stage.label}
                </p>
                {log && (
                  <p className="text-[8px] text-gray-500 font-medium mt-1 leading-tight">
                    {new Date(log.updated_at).toLocaleDateString()}<br/>
                    {new Date(log.updated_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default StatusTimeline;
