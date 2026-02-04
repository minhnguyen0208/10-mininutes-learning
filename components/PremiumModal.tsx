import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Check, Crown } from 'lucide-react';
import { Button } from './ui/Button';

interface PremiumModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpgrade: () => void;
}

export const PremiumModal: React.FC<PremiumModalProps> = ({ isOpen, onClose, onUpgrade }) => {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        />
        <motion.div 
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="relative w-full max-w-lg bg-surface border border-yellow-500/30 rounded-2xl shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-yellow-900/20 to-surface p-6 border-b border-yellow-500/20">
            <button onClick={onClose} className="absolute top-4 right-4 text-muted hover:text-white">
              <X size={20} />
            </button>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-yellow-500/20 rounded-lg text-yellow-500">
                <Crown size={24} />
              </div>
              <h2 className="text-xl font-bold text-white">Unlock Unlimited Storage</h2>
            </div>
            <p className="text-yellow-200/80">You've reached your free limit of 3 saved items.</p>
          </div>

          {/* Content */}
          <div className="p-6 space-y-6">
            <div className="space-y-3">
              {[
                "Unlimited saved English lessons",
                "Unlimited saved LeetCode problems",
                "Priority AI generation speed",
                "Export to PDF (Coming Soon)"
              ].map((feature, i) => (
                <div key={i} className="flex items-center gap-3 text-muted">
                  <Check size={16} className="text-primary" />
                  <span>{feature}</span>
                </div>
              ))}
            </div>

            <Button onClick={onUpgrade} className="w-full py-3 bg-gradient-to-r from-yellow-600 to-yellow-500 hover:from-yellow-500 hover:to-yellow-400 text-black font-bold border-none">
              Upgrade to Pro - $9/mo
            </Button>
            
            <p className="text-xs text-center text-muted">
              Secure payment processed by Stripe. Cancel anytime.
            </p>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};