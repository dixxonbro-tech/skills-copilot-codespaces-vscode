import { motion } from "framer-motion";

interface WorkspaceSyncCardProps {
  provider: "google" | "microsoft" | "apple";
  isSelected: boolean;
  isSyncing: boolean;
  onSelect: () => void;
}

const providerData = {
  google: {
    name: "Google Workspace",
    icon: (
      <svg viewBox="0 0 48 48" className="w-16 h-16">
        <path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24c0,11.045,8.955,20,20,20c11.045,0,20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z"/>
        <path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z"/>
        <path fill="#4CAF50" d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z"/>
        <path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.571c0.001-0.001,0.002-0.001,0.003-0.002l6.19,5.238C36.971,39.205,44,34,44,24C44,22.659,43.862,21.35,43.611,20.083z"/>
      </svg>
    )
  },
  microsoft: {
    name: "Microsoft 365",
    icon: (
      <svg viewBox="0 0 48 48" className="w-16 h-16">
        <path fill="#ff5722" d="M6 6H22V22H6z" transform="rotate(-180 14 14)"/>
        <path fill="#4caf50" d="M26 6H42V22H26z" transform="rotate(-180 34 14)"/>
        <path fill="#ffc107" d="M6 26H22V42H6z" transform="rotate(-180 14 34)"/>
        <path fill="#03a9f4" d="M26 26H42V42H26z" transform="rotate(-180 34 34)"/>
      </svg>
    )
  },
  apple: {
    name: "Apple",
    icon: (
      <svg viewBox="0 0 48 48" className="w-16 h-16">
        <path fill="#FFFFFF" d="M37.427,24.609c-0.048-4.814,3.927-7.126,4.105-7.233c-2.238-3.27-5.722-3.718-6.959-3.767c-2.962-0.3-5.781,1.743-7.287,1.743c-1.506,0-3.834-1.699-6.302-1.653c-3.244,0.047-6.234,1.883-7.906,4.783c-3.368,5.846-0.861,14.515,2.421,19.262c1.606,2.325,3.521,4.937,6.038,4.843c2.471-0.097,3.404-1.599,6.391-1.599c2.987,0,3.873,1.599,6.302,1.549c2.602-0.047,4.274-2.353,5.879-4.678c1.86-2.695,2.626-5.304,2.671-5.438C42.724,32.365,37.476,30.283,37.427,24.609z M32.118,11.661c1.337-1.621,2.238-3.873,1.992-6.118c-1.927,0.078-4.26,1.283-5.643,2.904c-1.241,1.435-2.329,3.721-2.037,5.92C28.558,14.461,30.781,13.282,32.118,11.661z"/>
      </svg>
    )
  }
};

export function WorkspaceSyncCard({ provider, isSelected, isSyncing, onSelect }: WorkspaceSyncCardProps) {
  const data = providerData[provider];

  return (
    <motion.button
      onClick={onSelect}
      whileHover={{ scale: 1.02, y: -4 }}
      whileTap={{ scale: 0.98 }}
      className={`
        relative p-8 rounded-2xl
        bg-white/5 backdrop-blur-sm
        border-2 transition-all duration-300
        ${isSelected
          ? "border-[var(--emerald)] bg-[var(--emerald)]/10 shadow-lg shadow-emerald-500/20"
          : "border-white/10 hover:border-white/20"
        }
      `}
    >
      <div className="flex flex-col items-center gap-4">
        <motion.div
          animate={{
            scale: isSelected ? 1.1 : 1,
          }}
          transition={{ duration: 0.2 }}
          className={isSelected ? "text-[var(--emerald)]" : ""}
        >
          {data.icon}
        </motion.div>
        <h3 className="text-lg text-white">{data.name}</h3>

        {/* Syncing Indicator */}
        {isSelected && isSyncing && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex space-x-1 mt-2"
          >
            <motion.div
              className="w-1.5 h-1.5 bg-[var(--emerald)] rounded-full"
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 0.6, repeat: Infinity, ease: "easeInOut" }}
            />
            <motion.div
              className="w-1.5 h-1.5 bg-[var(--emerald)] rounded-full"
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 0.6, repeat: Infinity, ease: "easeInOut", delay: 0.1 }}
            />
            <motion.div
              className="w-1.5 h-1.5 bg-[var(--emerald)] rounded-full"
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 0.6, repeat: Infinity, ease: "easeInOut", delay: 0.2 }}
            />
          </motion.div>
        )}
      </div>

      {isSelected && !isSyncing && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="absolute top-4 right-4 w-6 h-6 bg-[var(--emerald)] rounded-full flex items-center justify-center"
        >
          <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
          </svg>
        </motion.div>
      )}
    </motion.button>
  );
}
