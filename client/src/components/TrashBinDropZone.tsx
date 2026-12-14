import React from 'react';
import { createPortal } from 'react-dom';
import { Trash2 } from 'lucide-react';

interface TrashBinDropZoneProps {
  visible: boolean;
  isHovered: boolean;
}

export const TrashBinDropZone: React.FC<TrashBinDropZoneProps> = ({
  visible,
  isHovered
}) => {
  if (!visible) return null;

  const content = (
    <div
      data-trash-bin="true"
      role="region"
      aria-label="Trash bin drop zone"
      className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center space-x-2.5 px-6 py-3.5 rounded-full shadow-2xl transition-all duration-150 select-none border ${
        isHovered
          ? 'bg-red-600 text-white scale-110 ring-4 ring-red-300 border-red-700 shadow-red-500/50'
          : 'bg-slate-900/90 text-white border-slate-700/80 backdrop-blur-md scale-100'
      }`}
    >
      <Trash2 className={`w-5 h-5 ${isHovered ? 'animate-bounce text-white' : 'text-red-400'}`} />
      <span className="text-xs font-bold tracking-wide uppercase">
        {isHovered ? 'Release to Delete!' : 'Drop here to trash'}
      </span>
    </div>
  );

  return typeof document !== 'undefined' && document.body
    ? createPortal(content, document.body)
    : content;
};

