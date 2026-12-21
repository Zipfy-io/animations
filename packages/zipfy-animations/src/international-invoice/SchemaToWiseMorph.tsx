import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';

export interface SchemaToWiseMorphProps {
  mode: 'schema' | 'fx';
  renderSchema: () => React.ReactNode;
  renderFxCard: () => React.ReactNode;
}

const ENTER_EASE = [0.22, 1, 0.36, 1] as const;

export const SchemaToWiseMorph: React.FC<SchemaToWiseMorphProps> = ({
  mode,
  renderSchema,
  renderFxCard,
}) => {
  return (
    <div className="relative h-full w-full">
      <AnimatePresence mode="wait" initial={false}>
        {mode === 'schema' ? (
          <motion.div
            key="schema-content"
            initial={{ opacity: 0, y: 12 }}
            animate={{
              opacity: 1,
              y: 0,
              transition: { duration: 0.24, ease: ENTER_EASE },
            }}
            exit={{
              opacity: 0,
              y: -10,
              transition: { duration: 0.16, ease: 'easeIn' },
            }}
            className="h-full w-full"
          >
            {renderSchema()}
          </motion.div>
        ) : (
          <motion.div
            key="fx-content"
            initial={{ opacity: 0, y: 12 }}
            animate={{
              opacity: 1,
              y: 0,
              transition: { duration: 0.24, ease: ENTER_EASE },
            }}
            exit={{
              opacity: 0,
              y: -10,
              transition: { duration: 0.16, ease: 'easeIn' },
            }}
            className="h-full w-full"
          >
            {renderFxCard()}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
