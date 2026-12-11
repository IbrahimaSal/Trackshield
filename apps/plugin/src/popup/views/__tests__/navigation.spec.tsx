import { render, screen, fireEvent } from '@testing-library/react'
import App from '../../App.js'

describe('Navigation du popup', () => {
  it('ouvre chaque écran par le haut, même quand on avait fait défiler le précédent', () => {
    // Le popup défile d'un bloc : sur un site chargé, le bouton des flux est loin sous le premier écran
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    render(<App />)

    scrollTo.mockClear()
    fireEvent.click(screen.getByRole('button', { name: 'Voir les flux' }))
    expect(scrollTo).toHaveBeenCalledWith(0, 0)

    scrollTo.mockClear()
    fireEvent.click(screen.getByRole('button', { name: /retour/i }))
    expect(scrollTo).toHaveBeenCalledWith(0, 0)
  })
})
