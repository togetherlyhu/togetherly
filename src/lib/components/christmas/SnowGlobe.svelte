<script lang="ts">
	let { garland = false }: { garland?: boolean } = $props();
	let shakes = $state(0);
	let playing = $state(false);

	function shake() {
		shakes += 1;
		playing = true;
		setTimeout(() => (playing = false), 900);
	}
</script>

<button
	type="button"
	class:playing
	class="globe"
	aria-label="Rázd meg a karácsonyi hógömböt"
	onclick={shake}
>
	<div class="scene" aria-hidden="true">
		<div class="snow-drift"></div>
		<svg class="tree" viewBox="0 0 120 160" fill="none">
			<path d="M60 15 39 48h13L30 75h16L22 105h76L74 75h16L68 48h13L60 15Z" fill="url(#pine)" />
			<path d="M54 102h12v24H54z" fill="#79533c" />
			<g class:lit={garland} class="garland">
				<path
					class="garland-wire"
					d="M45 52c7 7 23 7 30 14-6 6-26 7-38 13 10 6 34 7 47 13-9 6-34 7-55 12"
				/>
				<circle cx="46" cy="53" r="2.2" />
				<circle cx="62" cy="59" r="2.2" />
				<circle cx="74" cy="65" r="2.2" />
				<circle cx="58" cy="72" r="2.2" />
				<circle cx="40" cy="79" r="2.2" />
				<circle cx="59" cy="85" r="2.2" />
				<circle cx="82" cy="91" r="2.2" />
				<circle cx="60" cy="98" r="2.2" />
				<circle cx="31" cy="104" r="2.2" />
			</g>
			<circle cx="48" cy="67" r="3.5" fill="#c56c5c" />
			<circle cx="69" cy="84" r="3.5" fill="#d9b66f" />
			<circle cx="43" cy="99" r="3.5" fill="#c56c5c" />
			<path d="m60 3 2.8 7.1L70 13l-7.2 2.7L60 23l-2.8-7.3L50 13l7.2-2.9L60 3Z" fill="#f3d48f" />
			<defs>
				<linearGradient id="pine" x1="60" y1="15" x2="60" y2="126" gradientUnits="userSpaceOnUse">
					<stop stop-color="#527c65" />
					<stop offset="1" stop-color="#244b3b" />
				</linearGradient>
			</defs>
		</svg>
	</div>
	<div class="base">EGYÜTT <span>{shakes > 0 ? `· ${shakes}` : ''}</span></div>
</button>

<style>
	.globe {
		width: 194px;
		border: 0;
		padding: 0;
		background: transparent;
		cursor: pointer;
		color: #fffaf1;
		-webkit-tap-highlight-color: transparent;
	}
	.globe:focus-visible {
		border-radius: 1rem;
		outline: 2px solid #f3d48f;
		outline-offset: 5px;
	}
	.scene {
		position: relative;
		width: 194px;
		height: 194px;
		border: 1px solid rgba(255, 255, 255, 0.72);
		border-radius: 50%;
		overflow: hidden;
		background: radial-gradient(circle at 42% 25%, #dcebe1 0%, #9bbcaf 48%, #5a8272 100%);
		box-shadow:
			inset -12px -12px 28px rgba(21, 54, 43, 0.28),
			inset 8px 8px 20px rgba(255, 255, 255, 0.5),
			0 15px 32px rgba(10, 28, 23, 0.26);
	}
	.scene::before {
		position: absolute;
		z-index: 2;
		inset: 0;
		background:
			radial-gradient(circle at 23% 30%, #fff 0 1px, transparent 1.7px),
			radial-gradient(circle at 72% 24%, #fff 0 1.5px, transparent 2px),
			radial-gradient(circle at 82% 43%, #fff 0 1px, transparent 1.7px),
			radial-gradient(circle at 31% 55%, #fff 0 1px, transparent 1.7px),
			radial-gradient(circle at 63% 48%, #fff 0 1px, transparent 1.7px),
			radial-gradient(circle at 18% 72%, #fff 0 1.5px, transparent 2px);
		content: '';
		pointer-events: none;
	}
	.scene::after {
		position: absolute;
		z-index: 3;
		top: 12px;
		left: 26px;
		width: 28px;
		height: 78px;
		border-radius: 50%;
		background: linear-gradient(180deg, rgba(255, 255, 255, 0.65), rgba(255, 255, 255, 0));
		content: '';
		transform: rotate(25deg);
		pointer-events: none;
	}
	.snow-drift {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		height: 24%;
		border-radius: 50% 50% 0 0;
		background: linear-gradient(180deg, #f8f6e9, #e5e9d8);
	}
	.tree {
		position: absolute;
		left: 50%;
		bottom: 20px;
		z-index: 1;
		width: 96px;
		height: 128px;
		transform: translateX(-50%);
	}
	.garland {
		transition: filter 0.25s ease;
	}
	.garland-wire {
		fill: none;
		stroke: #9c895e;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
		transition: stroke 0.25s ease;
	}
	.garland circle {
		fill: #a89568;
		transition: fill 0.25s ease;
	}
	.garland.lit {
		filter: drop-shadow(0 0 2px rgba(255, 226, 158, 0.7));
	}
	.garland.lit .garland-wire {
		stroke: #e4bd70;
	}
	.garland.lit circle {
		fill: #fff0b8;
	}
	.base {
		position: relative;
		z-index: 4;
		width: 148px;
		margin: -9px auto 0;
		border: 1px solid rgba(240, 218, 168, 0.4);
		border-radius: 0.45rem 0.45rem 1rem 1rem;
		padding: 0.62rem 0.5rem;
		background: linear-gradient(135deg, #9e6449, #613d32);
		box-shadow: 0 8px 15px rgba(10, 28, 23, 0.22);
		color: #fff5df;
		font-size: 0.62rem;
		font-weight: 700;
		letter-spacing: 0.16em;
	}
	.base span {
		letter-spacing: 0;
	}
	.playing .scene {
		animation: shake 750ms ease-in-out;
	}
	@keyframes shake {
		20% {
			transform: rotate(-6deg) translateY(-2px);
		}
		40% {
			transform: rotate(6deg) translateY(1px);
		}
		60% {
			transform: rotate(-4deg);
		}
		80% {
			transform: rotate(3deg);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.playing .scene {
			animation: none;
		}
	}
</style>
