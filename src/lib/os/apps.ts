import { mount, unmount } from 'svelte';
import { registerApp } from './app-registry.js';
import Terminal from '../apps/terminal/Terminal.svelte';
import FileManager from '../apps/file-manager/FileManager.svelte';
import TextEditor from '../apps/text-editor/TextEditor.svelte';
import Lessons from '../apps/lessons/Lessons.svelte';
import Settings from '../apps/settings/Settings.svelte';

const icons = {
	terminal: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" xmlns="http://www.w3.org/2000/svg"><rect x="2" y="3" width="16" height="14" rx="2"/><polyline points="5,8 8,10 5,12" stroke-linecap="round" stroke-linejoin="round"/><line x1="9" y1="12" x2="14" y2="12" stroke-linecap="round"/></svg>`,
	fileManager: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" xmlns="http://www.w3.org/2000/svg"><path d="M2 6a2 2 0 012-2h3l2 2h7a2 2 0 012 2v7a2 2 0 01-2 2H4a2 2 0 01-2-2V6z"/></svg>`,
	textEditor: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="3" width="14" height="14" rx="2"/><line x1="6" y1="7" x2="14" y2="7"/><line x1="6" y1="10" x2="14" y2="10"/><line x1="6" y1="13" x2="10" y2="13"/></svg>`,
	lessons: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" xmlns="http://www.w3.org/2000/svg"><path d="M10 2.5L2 7l8 4.5L18 7 10 2.5z"/><path d="M2 14l8 4.5L18 14"/><path d="M2 10.5l8 4.5 8-4.5"/></svg>`,
	settings: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" xmlns="http://www.w3.org/2000/svg"><circle cx="10" cy="10" r="2.5"/><path d="M16.2 12.5a1.4 1.4 0 00.3 1.5l.05.05a1.7 1.7 0 01-2.4 2.4l-.05-.05a1.4 1.4 0 00-1.5-.3 1.4 1.4 0 00-.85 1.28V17.5a1.7 1.7 0 01-3.4 0v-.08A1.4 1.4 0 007.5 16.2a1.4 1.4 0 00-1.55.28l-.05.05a1.7 1.7 0 01-2.4-2.4l.05-.05A1.4 1.4 0 003.8 12.5a1.4 1.4 0 00-1.28-.85H2.5a1.7 1.7 0 010-3.4h.08A1.4 1.4 0 003.8 7.5a1.4 1.4 0 00-.28-1.55l-.05-.05a1.7 1.7 0 012.4-2.4l.05.05A1.4 1.4 0 007.5 3.8a1.4 1.4 0 00.85-1.28V2.5a1.7 1.7 0 013.4 0v.08A1.4 1.4 0 0012.5 3.8a1.4 1.4 0 001.55-.28l.05-.05a1.7 1.7 0 012.4 2.4l-.05.05A1.4 1.4 0 0016.2 7.5a1.4 1.4 0 001.28.85H17.5a1.7 1.7 0 010 3.4h-.08a1.4 1.4 0 00-1.22.75z"/></svg>`
};

export function registerAllApps(): void {
	registerApp({
		id: 'terminal',
		title: 'Terminal',
		icon: icons.terminal,
		defaultWidth: 720,
		defaultHeight: 460,
		minWidth: 380,
		minHeight: 220,
		singleton: false,
		mount(container, ctx, props) {
			const winId = props?.winId as string | undefined;
			const instance = mount(Terminal, { target: container, props: { ctx, winId } });
			return () => unmount(instance);
		}
	});

	registerApp({
		id: 'file-manager',
		title: 'Files',
		icon: icons.fileManager,
		defaultWidth: 680,
		defaultHeight: 520,
		minWidth: 400,
		minHeight: 300,
		singleton: true,
		mount(container, ctx, props) {
			const instance = mount(FileManager, { target: container, props: { ctx } });
			return () => unmount(instance);
		}
	});

	registerApp({
		id: 'text-editor',
		title: 'Text Editor',
		icon: icons.textEditor,
		defaultWidth: 660,
		defaultHeight: 500,
		minWidth: 360,
		minHeight: 260,
		singleton: false,
		mount(container, ctx, props) {
			const file = typeof props?.file === 'string' ? props.file : null;
			const winId = typeof props?.winId === 'string' ? props.winId : null;
			const instance = mount(TextEditor, { target: container, props: { ctx, file, winId } });
			return () => unmount(instance);
		}
	});

	registerApp({
		id: 'lessons',
		title: 'Lessons',
		icon: icons.lessons,
		defaultWidth: 760,
		defaultHeight: 560,
		minWidth: 480,
		minHeight: 340,
		singleton: true,
		mount(container, ctx, props) {
			const instance = mount(Lessons, { target: container, props: { ctx } });
			return () => unmount(instance);
		}
	});

	registerApp({
		id: 'settings',
		title: 'Settings',
		icon: icons.settings,
		defaultWidth: 560,
		defaultHeight: 460,
		minWidth: 380,
		minHeight: 300,
		singleton: true,
		mount(container, ctx, props) {
			const instance = mount(Settings, { target: container, props: { ctx } });
			return () => unmount(instance);
		}
	});
}
