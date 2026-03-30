const darkBg = '#090713';

const defaultPalettes = {
	early: ['#fdf3f6', '#fbeef2', '#f9f0f3', '#f8eaf0'],
	morning: ['#f9f6ef', '#fbf8f2', '#f6f2ea', '#f7f4ed'],
	afternoon: ['#f2f7fb', '#eef5fb', '#f0f6fc', '#edf3f9'],
	evening: ['#f5eefb', '#f3ecfa', '#f6effc', '#f1e9f8'],
	late: ['#eae0f6', '#e7dcf4', '#e5d9f2', '#e9def5']
};

const now = new Date();
const dayNames = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const monthNames = [
	'enero',
	'febrero',
	'marzo',
	'abril',
	'mayo',
	'junio',
	'julio',
	'agosto',
	'septiembre',
	'octubre',
	'noviembre',
	'diciembre'
];

const vars = {
	dayName: dayNames[now.getDay()],
	monthName: monthNames[now.getMonth()],
	timeOfDay:
		now.getHours() <= 4
			? 'late'
			: now.getHours() <= 8
				? 'early'
				: now.getHours() <= 11
					? 'morning'
					: now.getHours() <= 16
						? 'afternoon'
						: now.getHours() <= 20
							? 'evening'
							: 'late',
	weather: null
};

let thoughts = [];
let lightPalettes = defaultPalettes;
let index = 0;
let clicks = 0;
let ended = false;
let heartClicks = 0;
let tickling = false;
let patienceTimer;

const el = document.getElementById('thought');
const hint = document.getElementById('hint');

function classifyWeather(code) {
	if (code === 0) return 'clear';
	if (code <= 3) return 'cloudy';
	if (code <= 67) return 'rain';
	if (code <= 77) return 'snow';
	if (code <= 99) return 'storm';
	return 'unknown';
}

async function getLocation() {
	try {
		const response = await fetch('https://ipwho.is/');
		if (!response.ok) return null;
		const data = await response.json();
		return { lat: data.latitude, lon: data.longitude };
	} catch {
		return null;
	}
}

async function getWeather(lat, lon) {
	try {
		const response = await fetch(
			`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=weather_code`
		);
		if (!response.ok) return null;
		const data = await response.json();
		return classifyWeather(data.current.weather_code);
	} catch {
		return null;
	}
}

function pickBg() {
	if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
		document.body.style.backgroundColor = darkBg;
		return;
	}
	const palette = lightPalettes[vars.timeOfDay] || defaultPalettes[vars.timeOfDay] || [];
	if (!palette.length) return;
	const randomIndex = Math.floor(Math.random() * palette.length);
	document.body.style.backgroundColor = palette[randomIndex];
}

function buildWeightedPool(available) {
	const pool = [];
	for (const arc of available) {
		const weatherConditions = arc.conditions && arc.conditions.weather;
		const weight = weatherConditions && weatherConditions.includes(vars.weather) ? 3 : 1;
		for (let i = 0; i < weight; i += 1) {
			pool.push(arc);
		}
	}
	return pool;
}

function selectArc(manifest) {
	const filtered = manifest.filter((arc) => {
		if (!arc.conditions) return true;

		if (arc.conditions.timeOfDay && !arc.conditions.timeOfDay.includes(vars.timeOfDay)) {
			return false;
		}

		if (arc.conditions.weather && vars.weather !== null && !arc.conditions.weather.includes(vars.weather)) {
			return false;
		}

		return true;
	});

	const pool = buildWeightedPool(filtered);
	const randomIndex = Math.floor(Math.random() * pool.length);
	return pool[randomIndex];
}

function interpolate(str) {
	return str.replace(/\{\{(\w+)\}\}/g, (match, key) => {
		if (Object.prototype.hasOwnProperty.call(vars, key)) {
			return vars[key];
		}
		return match;
	});
}

function showThought() {
	if (ended) return;

	if (index >= thoughts.length) {
		ended = true;
		el.classList.remove('visible');

		setTimeout(() => {
			el.innerHTML = '&#x2764;&#xFE0F;';
			el.classList.add('ended');
			el.classList.add('visible');
		}, 450);

		const hour = now.getHours();
		if (hour >= 2 && hour <= 4) {
			setTimeout(() => {
				const whisper = document.createElement('p');
				whisper.className = 'thought whisper';
				whisper.textContent = 've a dormir. mañana te necesita.';
				whisper.style.opacity = '0';
				whisper.style.transition = 'opacity 0.45s ease';
				document.body.appendChild(whisper);
				setTimeout(() => {
					whisper.style.opacity = '1';
				}, 50);
			}, 15000);
		}

		setTimeout(() => {
			const whisper = document.createElement('p');
			whisper.className = 'thought whisper';
			whisper.textContent = 'me alegra que estés disfrutando tu momento de calma.';
			whisper.style.opacity = '0';
			whisper.style.transition = 'opacity 0.45s ease';
			document.body.appendChild(whisper);
			setTimeout(() => {
				whisper.style.opacity = '1';
			}, 50);
		}, 60000);

		return;
	}

	el.classList.remove('visible');
	setTimeout(() => {
		el.innerHTML = thoughts[index++];
		el.classList.add('visible');
	}, 450);
}

async function init() {
	const location = await getLocation();

	if (location !== null) {
		vars.weather = await getWeather(location.lat, location.lon);
	}

	const manifestResponse = await fetch('arcs/manifest.json');
	const manifest = await manifestResponse.json();
	const chosen = selectArc(manifest);
	const arcResponse = await fetch(`arcs/${chosen.file}`);
	const arc = await arcResponse.json();

	thoughts = arc.thoughts.map(interpolate);

	if (arc.palettes) {
		lightPalettes = arc.palettes;
	}

	pickBg();

	setTimeout(() => {
		showThought();
	}, 800);

	patienceTimer = setTimeout(() => {
		hint.style.opacity = '0';
		setTimeout(() => {
			hint.textContent = 'no tuviste prisa. eso es poco común.';
			hint.style.opacity = '1';
		}, 5000);
	}, 60000);
}

document.addEventListener('click', () => {
	clicks += 1;

	if (clicks === 1) {
		hint.style.opacity = '0';
		clearTimeout(patienceTimer);
	}

	if (!ended) {
		pickBg();
		showThought();
	}

	if (ended) {
		heartClicks += 1;
		if (!tickling && heartClicks === 25) {
			tickling = true;
			el.classList.remove('visible');
			setTimeout(() => {
				el.innerHTML = '<em>eso hace cosquillas</em>';
				el.classList.add('visible');
				setTimeout(() => {
					el.classList.remove('visible');
					setTimeout(() => {
						el.innerHTML = '&#x2764;&#xFE0F;';
						el.classList.add('visible');
						tickling = false;
					}, 2000);
				}, 3000);
			}, 450);
		}
	}
});

setInterval(pickBg, 45000);

init();
