import { LESSONS } from './content.js';

const PROGRESS_KEY = 'linux-sim-lesson-progress';
const CMD_HISTORY_KEY = 'linux-sim-lesson-cmd-history';

class LessonProgressStore {
	completedSteps = $state<Set<string>>(new Set());
	commandHistory = $state<string[]>([]);

	constructor() {
		this.load();
	}

	private load() {
		try {
			const saved = localStorage.getItem(PROGRESS_KEY);
			if (saved) this.completedSteps = new Set(JSON.parse(saved) as string[]);
			const hist = localStorage.getItem(CMD_HISTORY_KEY);
			if (hist) this.commandHistory = JSON.parse(hist) as string[];
		} catch { /* ignore */ }
	}

	completeStep(stepId: string): void {
		this.completedSteps.add(stepId);
		try {
			localStorage.setItem(PROGRESS_KEY, JSON.stringify([...this.completedSteps]));
		} catch { /* ignore */ }
	}

	uncompleteStep(stepId: string): void {
		this.completedSteps.delete(stepId);
		try {
			localStorage.setItem(PROGRESS_KEY, JSON.stringify([...this.completedSteps]));
		} catch { /* ignore */ }
	}

	recordCommand(cmd: string): void {
		this.commandHistory = [cmd, ...this.commandHistory.slice(0, 499)];
		try {
			localStorage.setItem(CMD_HISTORY_KEY, JSON.stringify(this.commandHistory.slice(0, 500)));
		} catch { /* ignore */ }
	}

	reset(): void {
		this.completedSteps = new Set();
		this.commandHistory = [];
		try {
			localStorage.removeItem(PROGRESS_KEY);
			localStorage.removeItem(CMD_HISTORY_KEY);
		} catch { /* ignore */ }
	}

	get totalSteps(): number {
		return LESSONS.flatMap(l => l.steps).length;
	}

	get completedCount(): number {
		return this.completedSteps.size;
	}

	isLessonComplete(lessonId: string): boolean {
		const lesson = LESSONS.find(l => l.id === lessonId);
		if (!lesson) return false;
		return lesson.steps.every(s => this.completedSteps.has(s.id));
	}

	isLessonUnlocked(lessonId: string): boolean {
		const idx = LESSONS.findIndex(l => l.id === lessonId);
		if (idx === 0) return true;
		const prev = LESSONS[idx - 1];
		return prev ? this.isLessonComplete(prev.id) : true;
	}
}

export const lessonProgress = new LessonProgressStore();
