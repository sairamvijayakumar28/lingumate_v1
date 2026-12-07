import { BarChart3, BookOpen, ClipboardCheck, LayoutDashboard, Languages, MessagesSquare, Mic, PenLine, Settings, Trophy, type LucideIcon } from 'lucide-react';

export interface NavItem { path: string; label: string; icon: LucideIcon }
export const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  { title: 'Learn', items: [
    { path: '/dashboard', label: 'Home', icon: LayoutDashboard }, { path: '/classroom', label: 'Talk to teacher', icon: Mic },
    { path: '/lessons', label: 'Lessons', icon: BookOpen }, { path: '/grammar', label: 'Grammar', icon: PenLine },
    { path: '/vocabulary', label: 'Vocabulary', icon: Languages }, { path: '/roleplay', label: 'Roleplay', icon: MessagesSquare } ] },
  { title: 'My progress', items: [
    { path: '/progress', label: 'Progress', icon: BarChart3 }, { path: '/achievements', label: 'Achievements', icon: Trophy },
    { path: '/feedback', label: 'Feedback', icon: ClipboardCheck }, { path: '/settings', label: 'Settings', icon: Settings } ] },
];
export const LEARN_PATHS = ['/lessons', '/grammar', '/vocabulary', '/roleplay'];
