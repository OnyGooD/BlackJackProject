const API_BASE = 'https://deckofcardsapi.com/api/deck';

const dealerHandEl = document.getElementById('dealer-hand');
const playerHandEl = document.getElementById('player-hand');
const dealerScoreEl = document.getElementById('dealer-score');
const playerScoreEl = document.getElementById('player-score');
const messageEl = document.getElementById('message');
const remainingEl = document.getElementById('remaining');

const newGameBtn = document.getElementById('new-game');
const hitBtn = document.getElementById('hit');
const standBtn = document.getElementById('stand');

let deckId = null;
let dealerCards = [];
let playerCards = [];

function setMessage(text){ messageEl.textContent = text; }

function setRemaining(n){ remainingEl.textContent = `Maradék kártyák: ${n}`; }

function enableButtons({hit=false, stand=false}){
	hitBtn.disabled = !hit;
	standBtn.disabled = !stand;
}

function cardValue(card){
	const v = card.value;
	if(['JACK','QUEEN','KING'].includes(v)) return 10;
	if(v === 'ACE') return 11;
	return parseInt(v,10);
}

function computeScore(cards){
	let total = 0;
	let aces = 0;
	cards.forEach(c => {
		const v = c.value;
		if(v === 'ACE') { aces++; total += 11; }
		else if(['JACK','QUEEN','KING'].includes(v)) total += 10;
		else total += parseInt(v,10);
	});
	while(total > 21 && aces > 0){ total -= 10; aces--; }
	return total;
}

function renderHands(){
	dealerHandEl.innerHTML = '';
	playerHandEl.innerHTML = '';
	dealerCards.forEach((c,i)=>{
		const img = document.createElement('img');
		img.src = c.image;
		img.alt = `${c.value} ${c.suit}`;
		dealerHandEl.appendChild(img);
	});

	playerCards.forEach(c=>{
		const img = document.createElement('img');
		img.src = c.image;
		img.alt = `${c.value} ${c.suit}`;
		playerHandEl.appendChild(img);
	});

	const dealerScore = computeScore(dealerCards);
	const playerScore = computeScore(playerCards);
	dealerScoreEl.textContent = `Pont: ${dealerScore}`;
	playerScoreEl.textContent = `Pont: ${playerScore}`;
}

async function createDeck(){
	const res = await fetch(`${API_BASE}/new/shuffle/?deck_count=1`);
	const data = await res.json();
	deckId = data.deck_id;
	setRemaining(data.remaining);
}

async function drawCards(count){
	const res = await fetch(`${API_BASE}/${deckId}/draw/?count=${count}`);
	const data = await res.json();
	setRemaining(data.remaining);
	return data.cards;
}

async function startGame(){
	dealerCards = [];
	playerCards = [];
	setMessage('Keverés és osztás...');
	enableButtons({hit:false, stand:false});

	await createDeck();
	const cards = await drawCards(4);
	playerCards.push(cards[0], cards[2]);
	dealerCards.push(cards[1], cards[3]);
	renderHands();

	const playerScore = computeScore(playerCards);
	if(playerScore === 21){
		await revealDealerThenResolve();
		return;
	}

	setMessage('A te köröd. Válassz: Húzás vagy Állj.');
	enableButtons({hit:true, stand:true});
}

async function playerHit(){
	const cards = await drawCards(1);
	playerCards.push(cards[0]);
	renderHands();
	const playerScore = computeScore(playerCards);
	if(playerScore > 21){
		enableButtons({hit:false, stand:false});
		await revealDealerThenResolve();
	}
}

async function playerStand(){
	enableButtons({hit:false, stand:false});
	await dealerPlay();
	await revealDealerThenResolve();
}

async function dealerPlay(){
	renderHands();
	let score = computeScore(dealerCards);
	while(score < 17){
		const cards = await drawCards(1);
		dealerCards.push(cards[0]);
		score = computeScore(dealerCards);
		renderHands();
		await new Promise(r => setTimeout(r, 500));
	}
}

async function revealDealerThenResolve(){
	renderHands();
	const playerScore = computeScore(playerCards);
	const dealerScore = computeScore(dealerCards);

	let result = '';
	if(playerScore > 21){ result = 'Busted - Az osztó nyert.'; }
	else if(dealerScore > 21){ result = 'Az osztó busted - Te nyertél!'; }
	else if(playerScore === dealerScore){ result = 'Döntetlen.'; }
	else if(playerScore === 21 && playerCards.length === 2 && dealerScore !== 21){ result = 'Blackjack! Te nyertél.'; }
	else if(dealerScore === 21 && dealerCards.length === 2 && playerScore !== 21){ result = 'Az osztónak Blackjackje van. Vesztettél.'; }
	else if(playerScore > dealerScore){ result = 'Te nyertél!'; }
	else { result = 'Az osztó nyert.'; }

	setMessage(result);
}

newGameBtn.addEventListener('click', ()=>{ startGame(); });
hitBtn.addEventListener('click', ()=>{ playerHit(); });
standBtn.addEventListener('click', ()=>{ playerStand(); });

setRemaining('-');
