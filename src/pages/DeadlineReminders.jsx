import React, { useState, useEffect } from "react";
import { api } from "@/api/client";
import { Board } from "@/entities/Board";
import { Item } from "@/entities/Item";
import { NotificationSettings } from "@/entities/NotificationSettings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Bell, Mail, Clock, AlertTriangle, CheckCircle, Settings, CalendarDays, Send } from "lucide-react";
import { format, differenceInDays, isPast, isToday } from "date-fns";
import { motion } from "framer-motion";


export default function DeadlineReminders() {
  const [settings, setSettings] = useState(null);
  const [formData, setFormData] = useState({ user_email: "", days_before: 2, enabled: true, notify_overdue: true });
  const [upcomingItems, setUpcomingItems] = useState([]);
  const [boards, setBoards] = useState([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [sendSuccess, setSendSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    const [settingsList, allItems, allBoards, user] = await Promise.all([
      NotificationSettings.list(),
      Item.list("-updated_date", 200),
      Board.list(),
      api.auth.me()
    ]);

    const existingSettings = settingsList[0] || null;
    setSettings(existingSettings);
    setFormData(existingSettings || {
      user_email: user?.email || "",
      days_before: 2,
      enabled: true,
      notify_overdue: true
    });
    setBoards(allBoards);

    // Find items with due dates
    const itemsWithDueDates = allItems.filter(item => {
      const board = allBoards.find(b => b.id === item.board_id);
      const dueDateCol = board?.columns?.find(col => col.type === "date");
      return item.data?.[dueDateCol?.id];
    }).map(item => {
      const board = allBoards.find(b => b.id === item.board_id);
      const dueDateCol = board?.columns?.find(col => col.type === "date");
      const dueDate = new Date(item.data[dueDateCol.id]);
      const daysUntil = differenceInDays(dueDate, new Date());
      return { ...item, dueDate, daysUntil, boardTitle: board?.title, boardColor: board?.color };
    }).filter(item => item.daysUntil >= -30 && item.daysUntil <= 30)
      .sort((a, b) => a.daysUntil - b.daysUntil);

    setUpcomingItems(itemsWithDueDates);
    setIsLoading(false);
  };

  const handleSave = async () => {
    setIsSaving(true);
    if (settings?.id) {
      await NotificationSettings.update(settings.id, formData);
    } else {
      const created = await NotificationSettings.create(formData);
      setSettings(created);
    }
    setIsSaving(false);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const handleSendNow = async () => {
    if (!formData.user_email || !formData.enabled) return;
    setIsSending(true);

    const daysThreshold = formData.days_before || 2;
    const dueSoon = upcomingItems.filter(item =>
      (item.daysUntil >= 0 && item.daysUntil <= daysThreshold) ||
      (formData.notify_overdue && item.daysUntil < 0)
    );

    if (dueSoon.length === 0) {
      setIsSending(false);
      setSendSuccess(true);
      setTimeout(() => setSendSuccess(false), 3000);
      return;
    }

    const taskLines = dueSoon.map(item => {
      const label = item.daysUntil < 0
        ? `⚠️ OVERDUE by ${Math.abs(item.daysUntil)} day(s)`
        : item.daysUntil === 0
        ? "🔴 Due TODAY"
        : `🟡 Due in ${item.daysUntil} day(s) (${format(item.dueDate, "MMM d")})`;
      return `• ${item.title} [${item.boardTitle}] — ${label}`;
    }).join("\n");

    const body = `Hi,\n\nHere's your deadline reminder summary:\n\n${taskLines}\n\nStay on top of your work at Tuesday.com!`;

    await api.integrations.Core.SendEmail({
      to: formData.user_email,
      subject: `⏰ You have ${dueSoon.length} task(s) due soon — Tuesday.com`,
      body
    });

    setIsSending(false);
    setSendSuccess(true);
    setTimeout(() => setSendSuccess(false), 3000);
  };

  const getStatusBadge = (daysUntil) => {
    if (daysUntil < 0) return <Badge className="bg-red-100 text-red-700 border-red-200">Overdue {Math.abs(daysUntil)}d</Badge>;
    if (daysUntil === 0) return <Badge className="bg-red-500 text-white">Due Today</Badge>;
    if (daysUntil <= 2) return <Badge className="bg-orange-100 text-orange-700 border-orange-200">Due in {daysUntil}d</Badge>;
    if (daysUntil <= 7) return <Badge className="bg-yellow-100 text-yellow-700 border-yellow-200">Due in {daysUntil}d</Badge>;
    return <Badge variant="outline" className="text-slate-500">Due in {daysUntil}d</Badge>;
  };

  const alertItems = upcomingItems.filter(i => i.daysUntil <= (formData.days_before || 2));

  return (
    <div className="p-4 md:p-8 bg-[#F5F6F8] min-h-screen">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-[#0073EA] to-[#0056B3] rounded-xl flex items-center justify-center shadow-lg">
            <Bell className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[#323338]">Deadline Reminders</h1>
            <p className="text-[#676879] text-sm">Get notified before your tasks are due</p>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Settings Card */}
          <Card className="bg-white shadow-sm border-[#E1E5F3]">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-[#323338]">
                <Settings className="w-4 h-4" /> Notification Settings
              </CardTitle>
              <CardDescription>Configure when and where to receive reminders</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-[#323338] font-medium flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5" /> Reminder Email
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="your@email.com"
                  value={formData.user_email}
                  onChange={e => setFormData({ ...formData, user_email: e.target.value })}
                  className="border-[#E1E5F3]"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-[#323338] font-medium flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" /> Days Before Due Date
                </Label>
                <div className="flex gap-2">
                  {[1, 2, 3, 5, 7].map(d => (
                    <button
                      key={d}
                      onClick={() => setFormData({ ...formData, days_before: d })}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-all ${
                        formData.days_before === d
                          ? "bg-[#0073EA] text-white border-[#0073EA]"
                          : "bg-white text-[#323338] border-[#E1E5F3] hover:border-[#0073EA]"
                      }`}
                    >
                      {d}d
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between py-2 border-t border-[#E1E5F3]">
                <div>
                  <p className="text-sm font-medium text-[#323338]">Enable Reminders</p>
                  <p className="text-xs text-[#676879]">Turn notifications on/off</p>
                </div>
                <Switch
                  checked={formData.enabled}
                  onCheckedChange={v => setFormData({ ...formData, enabled: v })}
                />
              </div>

              <div className="flex items-center justify-between py-2 border-t border-[#E1E5F3]">
                <div>
                  <p className="text-sm font-medium text-[#323338]">Notify on Overdue</p>
                  <p className="text-xs text-[#676879]">Include already overdue tasks</p>
                </div>
                <Switch
                  checked={formData.notify_overdue}
                  onCheckedChange={v => setFormData({ ...formData, notify_overdue: v })}
                />
              </div>

              <div className="flex gap-2 pt-1">
                <Button onClick={handleSave} disabled={isSaving} className="flex-1 bg-[#0073EA] hover:bg-[#0056B3] text-white">
                  {isSaving ? "Saving..." : saveSuccess ? "✓ Saved!" : "Save Settings"}
                </Button>
                <Button
                  onClick={handleSendNow}
                  disabled={isSending || !formData.user_email || !formData.enabled}
                  variant="outline"
                  className="flex-1 border-[#E1E5F3]"
                >
                  <Send className="w-3.5 h-3.5 mr-1.5" />
                  {isSending ? "Sending..." : sendSuccess ? "✓ Sent!" : "Send Now"}
                </Button>
              </div>
              {sendSuccess && (
                <p className="text-sm text-green-600 text-center">
                  {alertItems.length > 0 ? `Reminder sent for ${alertItems.filter(i => i.daysUntil <= formData.days_before).length} tasks!` : "No urgent tasks right now — all clear!"}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Alert Summary */}
          <Card className={`shadow-sm border-2 ${alertItems.length > 0 ? "border-orange-200 bg-orange-50/30" : "border-green-200 bg-green-50/30"}`}>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-[#323338]">
                {alertItems.length > 0
                  ? <><AlertTriangle className="w-4 h-4 text-orange-500" /> {alertItems.length} Task{alertItems.length > 1 ? "s" : ""} Need Attention</>
                  : <><CheckCircle className="w-4 h-4 text-green-500" /> All Clear!</>
                }
              </CardTitle>
              <CardDescription>
                {alertItems.length > 0
                  ? `Due within ${formData.days_before} day(s) or overdue`
                  : "No upcoming deadlines in your reminder window"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {alertItems.length === 0 ? (
                <div className="text-center py-8">
                  <CheckCircle className="w-12 h-12 text-green-400 mx-auto mb-2" />
                  <p className="text-[#676879] text-sm">You're on top of everything!</p>
                </div>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {alertItems.map(item => (
                    <div key={item.id} className="flex items-center justify-between p-2.5 bg-white rounded-lg border border-[#E1E5F3]">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: item.boardColor || "#0073EA" }} />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#323338] truncate">{item.title}</p>
                          <p className="text-xs text-[#676879]">{item.boardTitle}</p>
                        </div>
                      </div>
                      {getStatusBadge(item.daysUntil)}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* All Upcoming Deadlines */}
        <Card className="bg-white shadow-sm border-[#E1E5F3]">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-[#323338]">
              <CalendarDays className="w-4 h-4" /> All Upcoming Deadlines
            </CardTitle>
            <CardDescription>All tasks with due dates in the next 30 days</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-2">
                {[1,2,3].map(i => <div key={i} className="h-12 bg-gray-100 rounded-lg animate-pulse" />)}
              </div>
            ) : upcomingItems.length === 0 ? (
              <div className="text-center py-8 text-[#676879]">
                <CalendarDays className="w-10 h-10 mx-auto mb-2 opacity-30" />
                <p>No tasks with due dates found. Add due date columns to your boards!</p>
              </div>
            ) : (
              <div className="space-y-2">
                {upcomingItems.map((item, i) => (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.03 }}
                    className="flex items-center justify-between p-3 rounded-lg border border-[#E1E5F3] hover:bg-[#F5F6F8] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: item.boardColor || "#0073EA" }} />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#323338] truncate">{item.title}</p>
                        <p className="text-xs text-[#676879]">{item.boardTitle} · {format(item.dueDate, "EEE, MMM d")}</p>
                      </div>
                    </div>
                    {getStatusBadge(item.daysUntil)}
                  </motion.div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}