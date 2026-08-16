<script lang="ts">
	import type { AppContext } from '$lib/os/app-registry.js';
	import { LESSONS } from './content.js';
	import { lessonProgress } from './store.svelte.js';
	import { validateChecks } from './validators.js';
	import type { Lesson, LessonStep } from './types.js';

	let { ctx }: { ctx: AppContext } = $props();

	let selectedLesson = $state<Lesson | null>(LESSONS[0]);
	let showHint = $state<Record<string, boolean>>({});
	let checkResult = $state<Record<string, { passed: boolean; message: string }>>({});
	let celebrating = $state<string | null>(null);

	function selectLesson(lesson: Lesson) {
		if (!lessonProgress.isLessonUnlocked(lesson.id)) return;
		selectedLesson = lesson;
		showHint = {};
		checkResult = {};
	}

	function toggleHint(stepId: string) {
		showHint[stepId] = !showHint[stepId];
	}

	function checkStep(lesson: Lesson, step: LessonStep) {
		if (step.checks.every((c) => c.type === 'manual-confirm')) {
			markDone(lesson, step);
			return;
		}
		const result = validateChecks(step.checks, ctx.fs, ctx.permCtx, lessonProgress.commandHistory);
		if (result.passed) {
			markDone(lesson, step);
			checkResult[step.id] = { passed: true, message: 'Great job!' };
		} else {
			checkResult[step.id] = {
				passed: false,
				message: result.failedDescription
					? `Not yet: ${result.failedDescription}`
					: 'Not done yet. Try again!'
			};
		}
	}

	function markDone(lesson: Lesson, step: LessonStep) {
		lessonProgress.completeStep(step.id);
		celebrating = step.id;
		setTimeout(() => {
			celebrating = null;
			// Auto-advance to next step
			const idx = lesson.steps.findIndex((s) => s.id === step.id);
			if (idx < lesson.steps.length - 1) {
				checkResult[step.id] = { passed: true, message: 'Step complete!' };
			}
		}, 1500);
	}

	const lessonStatus = $derived((lesson: Lesson) => {
		if (lessonProgress.isLessonComplete(lesson.id)) return 'complete';
		if (!lessonProgress.isLessonUnlocked(lesson.id)) return 'locked';
		return 'available';
	});
</script>

<div class="lessons-app">
	<!-- Sidebar -->
	<aside class="lesson-sidebar">
		<div class="sidebar-header">
			<h2 class="sidebar-title">Lessons</h2>
			<span class="sidebar-progress">{lessonProgress.completedCount}/{lessonProgress.totalSteps} steps</span>
		</div>
		<nav class="lesson-list" aria-label="Lesson list">
			{#each LESSONS as lesson, i (lesson.id)}
				{@const status = lessonStatus(lesson)}
				<button
					class="lesson-item"
					class:selected={selectedLesson?.id === lesson.id}
					class:complete={status === 'complete'}
					class:locked={status === 'locked'}
					onclick={() => selectLesson(lesson)}
					disabled={status === 'locked'}
					aria-current={selectedLesson?.id === lesson.id ? 'page' : undefined}
				>
					<span class="lesson-num">{i + 1}</span>
					<span class="lesson-icon">{lesson.icon}</span>
					<span class="lesson-name">{lesson.title}</span>
					{#if status === 'complete'}
						<span class="status-badge complete-badge">✓</span>
					{:else if status === 'locked'}
						<span class="status-badge locked-badge">🔒</span>
					{/if}
				</button>
			{/each}
		</nav>
	</aside>

	<!-- Content -->
	<main class="lesson-content">
		{#if selectedLesson}
			<div class="lesson-header">
				<span class="lesson-header-icon">{selectedLesson.icon}</span>
				<div>
					<h2 class="lesson-title">{selectedLesson.title}</h2>
					<p class="lesson-desc">{selectedLesson.description}</p>
				</div>
				{#if lessonProgress.isLessonComplete(selectedLesson.id)}
					<div class="lesson-complete-badge">🎉 Complete!</div>
				{/if}
			</div>

			<div class="steps-list">
				{#each selectedLesson.steps as step, i (step.id)}
					{@const isDone = lessonProgress.completedSteps.has(step.id)}
					{@const isCelebrating = celebrating === step.id}
					<div class="step" class:done={isDone} class:celebrating={isCelebrating}>
						<div class="step-header">
							<div class="step-num" aria-label={`Step ${i + 1}`}>{isDone ? '✓' : i + 1}</div>
							<div class="step-body">
								<!-- eslint-disable-next-line svelte/no-at-html-tags -->
								<p class="step-instruction">{@html step.instruction}</p>

								{#if step.hint && showHint[step.id]}
									<div class="step-hint" role="note">
										💡 {step.hint}
									</div>
								{/if}

								{#if checkResult[step.id]}
									<div
										class="check-result"
										class:pass={checkResult[step.id].passed}
										class:fail={!checkResult[step.id].passed}
										role="status"
									>
										{checkResult[step.id].passed ? '✅' : '❌'} {checkResult[step.id].message}
									</div>
								{/if}
							</div>
						</div>

						{#if !isDone}
							<div class="step-actions">
								{#if step.hint}
									<button class="hint-btn" onclick={() => toggleHint(step.id)}>
										{showHint[step.id] ? 'Hide hint' : 'Show hint'}
									</button>
								{/if}
								{#if step.checks.every((c) => c.type === 'manual-confirm')}
									<button class="done-btn" onclick={() => selectedLesson && markDone(selectedLesson, step)}>
										Mark done
									</button>
								{:else}
									<button class="check-btn" onclick={() => selectedLesson && checkStep(selectedLesson, step)}>
										Check ✓
									</button>
								{/if}
							</div>
						{/if}
					</div>
				{/each}
			</div>
		{:else}
			<div class="no-selection">
				<p>Select a lesson from the sidebar to get started.</p>
			</div>
		{/if}
	</main>
</div>

<style>
	.lessons-app {
		display: flex;
		height: 100%;
		background: var(--win-bg);
		color: var(--text);
		font-size: 0.85rem;
		overflow: hidden;
	}

	/* Sidebar */
	.lesson-sidebar {
		width: 220px;
		flex-shrink: 0;
		border-right: 1px solid var(--border);
		display: flex;
		flex-direction: column;
		background: var(--surface2);
		overflow: hidden;
	}

	.sidebar-header {
		padding: 12px 16px;
		border-bottom: 1px solid var(--border);
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-shrink: 0;
	}

	.sidebar-title {
		margin: 0;
		font-size: 0.9rem;
		font-weight: 600;
		color: var(--text);
	}

	.sidebar-progress {
		font-size: 0.72rem;
		color: var(--text-muted);
		background: var(--surface3);
		padding: 2px 7px;
		border-radius: 10px;
		border: 1px solid var(--border);
	}

	.lesson-list {
		flex: 1;
		overflow-y: auto;
		padding: 4px;
	}

	.lesson-item {
		width: 100%;
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 8px 10px;
		border: none;
		background: transparent;
		color: var(--text);
		border-radius: 6px;
		cursor: pointer;
		text-align: left;
		font-size: 0.8rem;
		transition: background 0.1s;
		margin-bottom: 2px;
	}

	.lesson-item:hover:not(:disabled) { background: var(--surface3); }
	.lesson-item.selected { background: var(--surface3); outline: 2px solid var(--accent); outline-offset: -2px; }
	.lesson-item.complete .lesson-name { color: var(--term-success); }
	.lesson-item.locked { opacity: 0.4; cursor: not-allowed; }

	.lesson-num {
		font-size: 0.68rem;
		color: var(--text-muted);
		width: 14px;
		text-align: right;
		flex-shrink: 0;
	}
	.lesson-icon { font-size: 1rem; flex-shrink: 0; }
	.lesson-name { flex: 1; font-size: 0.78rem; }

	.status-badge { font-size: 0.72rem; flex-shrink: 0; }
	.complete-badge { color: var(--term-success); font-weight: bold; }

	/* Content */
	.lesson-content {
		flex: 1;
		overflow-y: auto;
		padding: 20px;
	}

	.lesson-header {
		display: flex;
		align-items: flex-start;
		gap: 12px;
		margin-bottom: 24px;
		padding-bottom: 16px;
		border-bottom: 1px solid var(--border);
	}

	.lesson-header-icon { font-size: 2rem; }

	.lesson-title {
		margin: 0 0 4px;
		font-size: 1.1rem;
		font-weight: 600;
		color: var(--text);
	}

	.lesson-desc {
		margin: 0;
		color: var(--text-muted);
		font-size: 0.82rem;
		line-height: 1.4;
	}

	.lesson-complete-badge {
		margin-left: auto;
		padding: 6px 12px;
		background: var(--term-success);
		color: #000;
		border-radius: 12px;
		font-size: 0.78rem;
		font-weight: 600;
		white-space: nowrap;
	}

	/* Steps */
	.steps-list {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}

	.step {
		border: 1px solid var(--border);
		border-radius: 8px;
		padding: 14px 16px;
		transition: border-color 0.2s, background 0.2s;
	}

	.step.done {
		border-color: var(--term-success);
		background: rgba(158, 206, 106, 0.06);
	}

	.step.celebrating {
		border-color: var(--accent);
		animation: celebrate 0.4s ease;
	}

	@keyframes celebrate {
		0% { transform: scale(1); }
		50% { transform: scale(1.01); }
		100% { transform: scale(1); }
	}

	.step-header {
		display: flex;
		gap: 12px;
		align-items: flex-start;
	}

	.step-num {
		width: 24px;
		height: 24px;
		border-radius: 50%;
		background: var(--surface3);
		border: 1px solid var(--border);
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 0.72rem;
		font-weight: 600;
		flex-shrink: 0;
		color: var(--text-muted);
	}

	.step.done .step-num {
		background: var(--term-success);
		border-color: var(--term-success);
		color: #000;
	}

	.step-body { flex: 1; }

	.step-instruction {
		margin: 0 0 8px;
		line-height: 1.5;
		color: var(--text);
	}

	.step-instruction :global(code) {
		font-family: var(--font-mono);
		background: var(--surface3);
		padding: 1px 5px;
		border-radius: 3px;
		font-size: 0.85em;
		color: var(--accent);
	}

	.step-instruction :global(kbd) {
		font-family: var(--font-mono);
		background: var(--surface3);
		border: 1px solid var(--border);
		padding: 1px 5px;
		border-radius: 3px;
		font-size: 0.82em;
	}

	.step-hint {
		background: rgba(224, 175, 104, 0.12);
		border: 1px solid rgba(224, 175, 104, 0.3);
		border-radius: 6px;
		padding: 8px 10px;
		color: var(--term-tip);
		font-size: 0.78rem;
		line-height: 1.4;
		margin-bottom: 8px;
	}

	.check-result {
		font-size: 0.78rem;
		padding: 6px 10px;
		border-radius: 4px;
		margin-bottom: 8px;
	}
	.check-result.pass { background: rgba(158, 206, 106, 0.12); color: var(--term-success); }
	.check-result.fail { background: rgba(247, 118, 142, 0.12); color: var(--term-error); }

	.step-actions {
		display: flex;
		gap: 8px;
		margin-top: 10px;
		justify-content: flex-end;
	}

	.hint-btn {
		padding: 5px 12px;
		border-radius: 5px;
		border: 1px solid var(--border);
		background: transparent;
		color: var(--text-muted);
		cursor: pointer;
		font-size: 0.75rem;
		transition: background 0.1s;
	}
	.hint-btn:hover { background: var(--surface3); }

	.check-btn, .done-btn {
		padding: 5px 14px;
		border-radius: 5px;
		border: none;
		cursor: pointer;
		font-size: 0.75rem;
		font-weight: 500;
		transition: filter 0.1s;
	}
	.check-btn {
		background: var(--accent);
		color: var(--surface);
	}
	.done-btn {
		background: var(--term-success);
		color: #000;
	}
	.check-btn:hover, .done-btn:hover { filter: brightness(1.15); }

	.no-selection {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 100%;
		color: var(--text-muted);
	}

	/* Scrollbar */
	.lesson-list::-webkit-scrollbar, .lesson-content::-webkit-scrollbar { width: 6px; }
	.lesson-list::-webkit-scrollbar-track, .lesson-content::-webkit-scrollbar-track { background: transparent; }
	.lesson-list::-webkit-scrollbar-thumb, .lesson-content::-webkit-scrollbar-thumb { background: var(--border); border-radius: 3px; }
</style>
