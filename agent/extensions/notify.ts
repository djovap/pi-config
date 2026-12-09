/**
 * Idle notifications for Pi — Zed-native when running inside Zed's terminal.
 *
 * Why this exists: Pi emits nothing on `agent_settled`, so a finished run is silent.
 * Zed ignores OSC 777 and OSC 99 in its terminal; what it *does* react to here is a
 * plain BEL (`\x07`), which is how the questionnaire extension already gets its
 * attention notification. So the `zed` channel sends BEL. Newer Zed builds also
 * render OSC 9 (`ESC ] 9 ; <message> BEL`) as a View/Dismiss banner — available via
 * PI_NOTIFY_CHANNEL=osc9 if you want to try the richer payload.
 *
 * Notifications fire only once the run has really settled (after retries, compaction
 * retries and queued follow-ups). Every settle appends a line to /tmp/pi-notify.log
 * so the wiring can be verified without guessing.
 *
 * Channels (override with PI_NOTIFY_CHANNEL=zed|osc9|osc777|bell|system|off):
 *   zed      -> BEL (Zed's terminal turns it into an attention notification)
 *   osc9     -> OSC 9, newer Zed builds render it as a View/Dismiss banner
 *   osc777   -> OSC 777, for Ghostty / iTerm2 / WezTerm / Warp / VS Code
 *   system   -> terminal-notifier (fallback osascript), for plain terminals
 */

import { spawn } from "node:child_process";
import { appendFileSync } from "node:fs";
import { basename } from "node:path";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

const BEL = "\x07";
const LOG = "/tmp/pi-notify.log";

function debug(line: string): void {
	try {
		appendFileSync(LOG, `${new Date().toISOString()} ${line}\n`);
	} catch {
		// logging must never break the run
	}
}

function sanitize(text: string): string {
	return text.replace(/[\x00-\x1f\x7f]/g, " ").replace(/\s+/g, " ").trim();
}

function writeOsc(sequence: string): void {
	try {
		process.stdout.write(sequence);
	} catch {
		// Terminal attention is best effort; never affect the agent.
	}
}

type Channel = "zed" | "osc9" | "osc777" | "bell" | "system" | "off";

function pickChannel(): Channel {
	const override = process.env.PI_NOTIFY_CHANNEL as Channel | undefined;
	if (override && ["zed", "osc9", "osc777", "bell", "system", "off"].includes(override)) return override;

	const program = process.env.TERM_PROGRAM ?? "";
	if (process.env.ZED_TERM || program === "zed") return "zed";
	if (["ghostty", "iTerm.app", "WezTerm", "WarpTerminal", "vscode", "Hyper"].includes(program)) {
		return "osc777";
	}
	return "system";
}

function notifySystem(title: string, body: string): void {
	// terminal-notifier gives us a stable sender name and notification grouping.
	const tn = spawn(
		"terminal-notifier",
		["-title", title, "-message", body, "-group", `pi-${basename(process.cwd())}`],
		{ stdio: "ignore", detached: true },
	);
	tn.on("error", () => {
		const { command, args } =
			process.platform === "darwin"
				? {
						command: "osascript",
						args: [
							"-e",
							`display notification "${sanitize(body).replace(/"/g, '\\"')}" with title "${sanitize(title).replace(/"/g, '\\"')}"`,
						],
					}
				: { command: "notify-send", args: [title, body] };
		const child = spawn(command, args, { stdio: "ignore", detached: true });
		child.on("error", () => {});
		child.unref();
	});
	tn.unref();
}

function notify(channel: Channel, title: string, body: string): void {
	if (channel === "off") return;
	if (channel === "zed" || channel === "bell") {
		// Plain BEL: the one signal this Zed build demonstrably turns into a notification.
		writeOsc(BEL);
		return;
	}
	if (channel === "osc9") {
		// OSC 9: single free-text payload; newer Zed builds render it as "View / Dismiss".
		writeOsc(`\x1b]9;${sanitize(`${title} ${body}`)}${BEL}`);
		return;
	}
	if (channel === "osc777") {
		writeOsc(`\x1b]777;notify;${sanitize(title)};${sanitize(body)}${BEL}`);
		return;
	}
	notifySystem(title, body);
}

export default function (pi: ExtensionAPI) {
	let startedAt = Date.now();
	let aborted = false;

	pi.on("agent_start", () => {
		startedAt = Date.now();
		aborted = false;
	});

	pi.on("agent_settled", (event, ctx) => {
		if (!ctx.hasUI || ctx.mode !== "tui") return; // RPC/print/JSON callers read the result themselves

		aborted = event.aborted;
		const seconds = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
		const duration = seconds < 60 ? `${seconds}s` : `${Math.floor(seconds / 60)}m${seconds % 60}s`;
		const project = basename(ctx.cwd);
		const title = aborted ? "Pi ⚠" : "Pi ✓";
		const body = `${aborted ? "aborted" : "done"} · ${duration} · ${project}`;

		const channel = pickChannel();
		debug(`${channel} ${title} ${body}`);
		notify(channel, title, body);

		if (process.env.PI_NOTIFY_SOUND) {
			const sound = spawn(process.env.PI_NOTIFY_SOUND, { shell: true, stdio: "ignore", detached: true });
			sound.on("error", () => {});
			sound.unref();
		}
	});
}
