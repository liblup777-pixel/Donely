"use client";

import {
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import { AnimatePresence, motion, type Variants } from "framer-motion";
import { Search, Send } from "lucide-react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

function useDebounce<T>(value: T, delay = 200): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}

export interface Action {
  id: string;
  label: string;
  icon: ReactNode;
  description?: string;
  short?: string;
  end?: string;
  group?: string;
}

interface ActionSearchBarProps {
  actions: Action[];
  query: string;
  onQueryChange: (query: string) => void;
  label?: string;
  placeholder?: string;
  emptyText?: string;
  onSelect?: (action: Action) => void;
}

function ActionSearchBar({
  actions,
  query,
  onQueryChange,
  label = "Поиск услуги",
  placeholder = "Что вам нужно?",
  emptyText = "Ничего не нашлось",
  onSelect,
}: ActionSearchBarProps) {
  const [isFocused, setIsFocused] = useState(false);
  const [highlighted, setHighlighted] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const debouncedQuery = useDebounce(query, 200);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  const results = useMemo(() => {
    const normalized = debouncedQuery.trim().toLowerCase();
    if (!normalized) return actions;

    return actions.filter((action) => {
      const searchable =
        `${action.label} ${action.description ?? ""} ${action.group ?? ""}`.toLowerCase();
      return searchable.includes(normalized);
    });
  }, [actions, debouncedQuery]);

  useEffect(() => {
    setHighlighted(0);
  }, [debouncedQuery]);

  const select = (action: Action) => {
    onQueryChange(action.label);
    onSelect?.(action);
    setIsFocused(false);
    inputRef.current?.blur();
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (!isFocused || results.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setHighlighted((index) => (index + 1) % results.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlighted((index) => (index - 1 + results.length) % results.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      select(results[highlighted]);
    } else if (event.key === "Escape") {
      setIsFocused(false);
      inputRef.current?.blur();
    }
  };

  const container: Variants = {
    hidden: { opacity: 0, height: 0 },
    show: {
      opacity: 1,
      height: "auto",
      transition: { height: { duration: 0.35 }, staggerChildren: 0.06 },
    },
    exit: {
      opacity: 0,
      height: 0,
      transition: { height: { duration: 0.25 }, opacity: { duration: 0.15 } },
    },
  };

  const item: Variants = {
    hidden: { opacity: 0, y: 12 },
    show: { opacity: 1, y: 0, transition: { duration: 0.25 } },
    exit: { opacity: 0, y: -8, transition: { duration: 0.15 } },
  };

  return (
    <div className="relative w-full">
      <label
        className="mb-1 block text-xs font-medium text-gray-500 dark:text-gray-400"
        htmlFor="service-search"
      >
        {label}
      </label>

      <div className="relative">
        <Input
          ref={inputRef}
          id="service-search"
          type="text"
          placeholder={placeholder}
          value={query}
          onChange={(event) => {
            onQueryChange(event.target.value);
            setIsFocused(true);
          }}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setTimeout(() => setIsFocused(false), 150)}
          onKeyDown={handleKeyDown}
          autoComplete="off"
          className="h-9 rounded-lg py-1.5 pl-3 pr-9 text-sm focus-visible:ring-offset-0"
        />

        <div className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2">
          <AnimatePresence mode="popLayout">
            {query.length > 0 ? (
              <motion.div
                key="send"
                initial={{ y: -20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 20, opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <Send className="h-4 w-4 text-gray-400 dark:text-gray-500" />
              </motion.div>
            ) : (
              <motion.div
                key="search"
                initial={{ y: -20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 20, opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <Search className="h-4 w-4 text-gray-400 dark:text-gray-500" />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <AnimatePresence>
        {isFocused && (
          <motion.div
            className="absolute left-0 right-0 z-20 mt-1 w-full overflow-hidden rounded-md border bg-white shadow-sm dark:border-gray-800 dark:bg-black"
            variants={container}
            initial="hidden"
            animate="show"
            exit="exit"
            onMouseDown={(event) => event.preventDefault()}
          >
            {results.length > 0 ? (
              <motion.ul className="max-h-80 overflow-y-auto overscroll-contain">
                {results.map((action, index) => (
                  <Fragment key={action.id}>
                    {action.group && results[index - 1]?.group !== action.group && (
                      <li className="sticky top-0 z-10 bg-white px-3 pb-1 pt-2 text-[10.5px] font-semibold uppercase tracking-wider text-gray-500 dark:bg-black dark:text-gray-400">
                        {action.group}
                      </li>
                    )}
                    <motion.li
                      variants={item}
                      layout
                      onMouseEnter={() => setHighlighted(index)}
                      onClick={() => select(action)}
                      className={cn(
                        "flex cursor-pointer items-center justify-between rounded-md px-3 py-2",
                        index === highlighted
                          ? "bg-gray-200 dark:bg-zinc-900"
                          : "hover:bg-gray-200 dark:hover:bg-zinc-900"
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="text-gray-500">{action.icon}</span>
                        <span className="truncate text-sm font-medium text-gray-900 dark:text-gray-100">
                          {action.label}
                        </span>
                        <span className="shrink-0 text-xs text-gray-400">
                          {action.description}
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="text-xs text-gray-400">{action.short}</span>
                        <span className="text-right text-xs text-gray-400">
                          {action.end}
                        </span>
                      </div>
                    </motion.li>
                  </Fragment>
                ))}
              </motion.ul>
            ) : (
              <div className="px-3 py-6 text-center text-sm text-gray-500">
                {emptyText}
              </div>
            )}

            <div className="mt-2 border-t border-gray-100 px-3 py-2 dark:border-gray-800">
              <div className="flex items-center justify-between text-xs text-gray-500">
                <span>⌘K — открыть</span>
                <span>ESC — закрыть</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export { ActionSearchBar };
