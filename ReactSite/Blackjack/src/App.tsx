import { useState, useEffect } from 'react'
import './App.css'

interface Card {
  code: string
  image: string
  value: string
  suit: string
}

interface játékmukodes {
  deckId: string | null
  játékos_kártyák: Card[]
  osztóLapok: Card[]
  vege: boolean
  játékKezdődött: boolean
  játékos_megállt: boolean
  üzenet: string
  játékospontszám: number
  osztóPontszám: number
}

function App() {
  const [játékmukodes, setjátékmukodes] = useState<játékmukodes>({
    deckId: null,
    játékos_kártyák: [],
    osztóLapok: [],
    vege: false,
    játékKezdődött: false,
    játékos_megállt: false,
    üzenet: 'Nyomj az Új Játék gombra a kezdéshez!',
    játékospontszám: 0,
    osztóPontszám: 0,
  })

  const pontSzamitas = (cards: Card[]): number => {
    let score = 0
    let aces = 0

    for (const card of cards) {
      const value = card.value
      if (value === 'ACE') {
        aces++
        score += 11
      } else if (['KING', 'QUEEN', 'JACK'].includes(value)) {
        score += 10
      } else {
        score += parseInt(value, 10)
      }
    }

    while (score > 21 && aces > 0) {
      score -= 10
      aces--
    }

    return score
  }

  const játékBeállítás = async () => {
    try {
      const deckResponse = await fetch('https://deckofcardsapi.com/api/deck/new/shuffle/?deck_count=1')
      const deckData = await deckResponse.json()
      
      const cardsResponse = await fetch(`https://deckofcardsapi.com/api/deck/${deckData.deck_id}/draw/?count=4`)
      const cardsData = await cardsResponse.json()
      
      const játékos_kártyák = [cardsData.cards[0], cardsData.cards[2]]
      const osztóLapok = [cardsData.cards[1], cardsData.cards[3]]

      setjátékmukodes({
        deckId: deckData.deck_id,
        játékos_kártyák,
        osztóLapok,
        vege: false,
        játékKezdődött: true,
        játékos_megállt: false,
        üzenet: 'A te köröd jön!',
        játékospontszám: pontSzamitas(játékos_kártyák),
        osztóPontszám: pontSzamitas([osztóLapok[0]]),
      })
    } catch (error) {
      console.error('Hiba a játék indításakor:', error)
      setjátékmukodes(prev => ({ ...prev, üzenet: 'Hiba a játék indításakor!' }))
    }
  }

  const húzLapot = async (játékosSzámára: boolean) => {
    if (!játékmukodes.deckId || játékmukodes.vege) return

    try {
      const response = await fetch(`https://deckofcardsapi.com/api/deck/${játékmukodes.deckId}/draw/?count=1`)
      const data = await response.json()
      const újLap = data.cards[0]

      let újJátékos_kártyák = játékmukodes.játékos_kártyák

      if (játékosSzámára) {
        újJátékos_kártyák = [...játékmukodes.játékos_kártyák, újLap]
        const játékospontszám = pontSzamitas(újJátékos_kártyák)

        if (játékospontszám > 21) {
          setjátékmukodes(prev => ({
            ...prev,
            játékos_kártyák: újJátékos_kártyák,
            játékospontszám,
            vege: true,
            üzenet: 'Busted! 21 felett vagy. Az osztó nyer!',
          }))
          return
        }

        setjátékmukodes(prev => ({
          ...prev,
          játékos_kártyák: újJátékos_kártyák,
          játékospontszám,
          üzenet: 'A te köröd jön!',
        }))
      }
    } catch (error) {
      console.error('Hiba lap húzásakor:', error)
    }
  }

  const megállsz = async () => {
    if (!játékmukodes.deckId) return

    setjátékmukodes(prev => ({ ...prev, játékos_megállt: true }))

    let újOsztóLapok = [...játékmukodes.osztóLapok]
    let osztóPontszám = pontSzamitas(újOsztóLapok)

    while (osztóPontszám < 17) {
      try {
        const response = await fetch(`https://deckofcardsapi.com/api/deck/${játékmukodes.deckId}/draw/?count=1`)
        const data = await response.json()
        újOsztóLapok = [...újOsztóLapok, data.cards[0]]
        osztóPontszám = pontSzamitas(újOsztóLapok)
      } catch (error) {
        console.error('Hiba az osztó lapjainak húzásakor:', error)
        break
      }
    }

    const játékospontszám = játékmukodes.játékospontszám
    let üzenet = ''

    if (osztóPontszám > 21) {
      üzenet = 'Az osztó busted! Nyersz!'
    } else if (osztóPontszám > játékospontszám) {
      üzenet = 'Az osztó nyer!'
    } else if (osztóPontszám < játékospontszám) {
      üzenet = 'Nyersz!'
    } else {
      üzenet = 'Döntetlen!'
    }

    setjátékmukodes(prev => ({
      ...prev,
      osztóLapok: újOsztóLapok,
      osztóPontszám,
      vege: true,
      üzenet,
    }))
  }

  const újJáték = () => {
    játékBeállítás()
  }

  useEffect(() => {
  }, [])

  return (
    <div className="blackjack-container">
      <h1>♠ Blackjack ♠</h1>
      
      <div className="game-area">
        <div className="hand dealer-hand">
          <h2>Osztó</h2>
          <div className="cards">
            {játékmukodes.osztóLapok.map((card, idx) => (
              <img
                key={idx}
                src={card.image}
                alt={`${card.value} of ${card.suit}`}
                className="card"
              />
            ))}
          </div>
          <p className="score">Pontszám: {játékmukodes.játékKezdődött ? játékmukodes.osztóPontszám : '?'}</p>
        </div>

        <div className="message-box">
          <p className="message">{játékmukodes.üzenet}</p>
        </div>

        <div className="hand player-hand">
          <h2>Te</h2>
          <div className="cards">
            {játékmukodes.játékos_kártyák.map((card, idx) => (
              <img
                key={idx}
                src={card.image}
                alt={`${card.value} of ${card.suit}`}
                className="card"
              />
            ))}
          </div>
          <p className="score">Pontszám: {játékmukodes.játékospontszám}</p>
        </div>
      </div>

      <div className="buttons">
        {!játékmukodes.játékKezdődött && (
          <button className="btn btn-primary" onClick={újJáték}>
            Új Játék
          </button>
        )}
        {játékmukodes.játékKezdődött && !játékmukodes.vege && (
          <>
            <button className="btn btn-success" onClick={() => húzLapot(true)}>
              Húz
            </button>
            <button className="btn btn-warning" onClick={megállsz}>
              Megáll
            </button>
          </>
        )}
        {játékmukodes.vege && (
          <button className="btn btn-primary" onClick={újJáték}>
            Új Játék
          </button>
        )}
      </div>
    </div>
  )
}

export default App
