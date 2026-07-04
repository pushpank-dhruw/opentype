import { Link, useNavigate } from "@tanstack/react-router";
import { Library, PenLine, Settings } from "lucide-react";
import type { ReactNode } from "react";

import { createEntry } from "@/lib/entries";

function IconLink({
	to,
	label,
	children,
}: {
	to: string;
	label: string;
	children: ReactNode;
}) {
	return (
		<Link
			to={to}
			aria-label={label}
			title={label}
			className="grid size-9 place-items-center rounded-xl text-ink/60 transition-colors hover:bg-ink/8 hover:text-ink dark:text-ink-dark/60 dark:hover:bg-ink-dark/10 dark:hover:text-ink-dark"
		>
			{children}
		</Link>
	);
}

export function TopBar({ actions }: { actions?: ReactNode }) {
	const navigate = useNavigate();

	const onNew = async () => {
		const entry = await createEntry();
		await navigate({ to: "/e/$id", params: { id: entry.id } });
	};

	return (
		<header className="fixed inset-x-0 top-0 z-20">
			<div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
				<Link
					to="/"
					className="rounded-lg px-2 py-1 font-semibold text-ink/80 text-sm tracking-tight transition-colors hover:text-ink dark:text-ink-dark/80 dark:hover:text-ink-dark"
				>
					opentype
				</Link>
				<nav className="flex items-center gap-1 rounded-2xl border border-ink/6 bg-white/70 p-1 shadow-ink/5 shadow-lg backdrop-blur dark:border-ink-dark/8 dark:bg-canvas-dark/70 dark:shadow-black/20">
					{actions}
					<button
						type="button"
						aria-label="New entry"
						title="New entry"
						onClick={() => void onNew()}
						className="grid size-9 place-items-center rounded-xl text-ink/60 transition-colors hover:bg-ink/8 hover:text-ink dark:text-ink-dark/60 dark:hover:bg-ink-dark/10 dark:hover:text-ink-dark"
					>
						<PenLine className="size-4.5" />
					</button>
					<IconLink to="/entries" label="All entries">
						<Library className="size-4.5" />
					</IconLink>
					<IconLink to="/settings" label="Settings">
						<Settings className="size-4.5" />
					</IconLink>
				</nav>
			</div>
		</header>
	);
}
