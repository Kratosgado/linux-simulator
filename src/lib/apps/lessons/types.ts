export interface LessonCheck {
	type: 'command-run' | 'vfs-state' | 'manual-confirm';
	pattern?: string;
	pathExists?: string;
	description: string;
}

export interface LessonStep {
	id: string;
	instruction: string;
	hint?: string;
	checks: LessonCheck[];
}

export interface Lesson {
	id: string;
	title: string;
	description: string;
	icon: string;
	steps: LessonStep[];
}
