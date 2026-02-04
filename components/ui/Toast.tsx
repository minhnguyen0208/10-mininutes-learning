import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle, CheckCircle, X } from 'lucide-react';

export interface ToastProps {
    message: string;
    type: 'error' | 'success' | 'info';
    onClose: () => void;
    isVisible: boolean;
}

export const Toast: React.FC<ToastProps> = ({ message, type, onClose, isVisible }) => {
    useEffect(() => {
        if (isVisible) {
            const timer = setTimeout(() => {
                onClose();
            }, 5000);
            return () => clearTimeout(timer);
        }
    }, [isVisible, onClose]);

    const colors = {
        error: 'bg-red-500/10 border-red-500/20 text-red-500',
        success: 'bg-green-500/10 border-green-500/20 text-green-500',
        info: 'bg-primary/10 border-primary/20 text-primary',
    };

    const Icons = {
        error: AlertCircle,
        success: CheckCircle,
        info: AlertCircle,
    };

    const Icon = Icons[type];

    return (
        <AnimatePresence>
            {isVisible && (
                <motion.div
                    initial={{ opacity: 0, x: 100, scale: 0.9 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: 100, scale: 0.9, transition: { duration: 0.2 } }}
                    className={`fixed bottom-8 right-8 z-[100] min-w-[320px] max-w-md p-4 rounded-2xl border backdrop-blur-xl shadow-2xl flex items-center gap-4 ${colors[type]}`}
                >
                    <div className="shrink-0">
                        <Icon size={24} />
                    </div>
                    <p className="flex-1 text-sm font-bold leading-tight">{message}</p>
                    <button
                        onClick={onClose}
                        className="p-1 hover:bg-white/10 rounded-lg transition-colors"
                    >
                        <X size={18} />
                    </button>
                </motion.div>
            )}
        </AnimatePresence>
    );
};
