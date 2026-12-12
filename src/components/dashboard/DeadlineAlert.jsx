import React, { useState, useEffect } from "react";
import { api } from "@/api/client";
import { Board } from "@/entities/Board";
import { Item } from "@/entities/Item";
import { NotificationSettings } from "@/entities/NotificationSettings";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Bell, X, AlertTriangle } from "lucide-react";
import { differenceInDays } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";


export default function DeadlineAlert() {
  const [alertCount, setAlertCount] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    checkDeadlines();
  }, []);

  const checkDeadlines = async () => {
    const [settingsList, allItems, allBoards] = await Promise.all([
      NotificationSettings.list(),
      Item.list("-updated_date", 200),
      Board.list()
    ]);

    const settings = settingsList[0];
    if (!settings?.enabled) { setChecked(true); return; }

    const daysThreshold = settings.days_before || 2;

    const count = allItems.filter(item => {
      const board = allBoards.find(b => b.id === item.board_id);
      const dueDateCol = board?.columns?.find(col => col.type === "date");
      const rawDate = item.data?.[dueDateCol?.id];
      if (!rawDate) return false;
      const daysUntil = differenceInDays(new Date(rawDate), new Date());
      return daysUntil <= daysThreshold && (daysUntil >= 0 || settings.notify_overdue);
    }).length;

    setAlertCount(count);
    setChecked(true);
  };

  if (!checked || alertCount === 0 || dismissed) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -12 }}
        className="bg-orange-50 border border-orange-200 rounded-xl p-3 flex items-center justify-between gap-3"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center flex-shrink-0">
            <AlertTriangle className="w-4 h-4 text-orange-500" />
          </div>
          <p className="text-sm font-medium text-orange-800">
            {alertCount} task{alertCount > 1 ? "s are" : " is"} due soon or overdue.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to={createPageUrl("DeadlineReminders")}>
            <button className="text-xs font-semibold text-orange-700 hover:text-orange-900 underline underline-offset-2 whitespace-nowrap">
              View & Notify
            </button>
          </Link>
          <button onClick={() => setDismissed(true)} className="p-1 hover:bg-orange-100 rounded">
            <X className="w-3.5 h-3.5 text-orange-500" />
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}