async function start() {
  const temperatureOutput = document.querySelector("#temperature-output")
  if (!temperatureOutput) return

  try {
    const response = await fetch("https://api.weather.gov/gridpoints/MFL/110,50/forecast")
    if (!response.ok) throw new Error("Weather request failed")

    const weatherData = await response.json()
    const ourTemperature = weatherData.properties.periods[0].temperature
    temperatureOutput.textContent = ourTemperature
  } catch (error) {
    console.error("Weather fetch failed:", error)
    temperatureOutput.textContent = "N/A"
  }
}

// pet filter button code
const allButtons = document.querySelectorAll(".pet-filter button")

allButtons.forEach(el => {
  el.addEventListener("click", handleButtonClick)
})

function handleButtonClick(e) {
  allButtons.forEach(el => el.classList.remove("active"))
  e.target.classList.add("active")

  const currentFilter = e.target.dataset.filter
  document.querySelectorAll(".pet-card").forEach(el => {
    if (currentFilter == el.dataset.species || currentFilter == "all") {
      el.style.display = "grid"
    } else {
      el.style.display = "none"
    }
  })
}

let thankYouTimeout

function openOverlay(el) {
  const formContent = document.querySelector(".form-content")
  const overlay = document.querySelector(".form-overlay")
  const petCard = el.closest(".pet-card")

  if (!formContent || !overlay || !petCard) return

  const thankYou = document.querySelector(".thank-you-message")
  if (thankYou) thankYou.textContent = "Thank you for reaching out."
  const thankYouOverlay = document.querySelector(".thank-you")
  if (thankYouOverlay) thankYouOverlay.classList.remove("thank-you--visible")

  formContent.dataset.id = el.dataset.id

  const petNameElement = petCard.querySelector(".pet-name")
  const petPhotoElement = petCard.querySelector(".pet-card-photo img")
  const formPetName = document.querySelector(".form-photo p strong")
  const formPhoto = document.querySelector(".form-photo img")

  if (petNameElement && formPetName) {
    formPetName.textContent = petNameElement.textContent.trim() + "."
  }

  if (petPhotoElement && formPhoto) {
    formPhoto.src = petPhotoElement.src
  }

  overlay.classList.add("form-over-lay--is-visible")
}

const closeButton = document.querySelector(".close-form-overlay")
if (closeButton) {
  closeButton.addEventListener("click", closeOverlay)
}

function closeOverlay() {
  if (thankYouTimeout !== undefined) {
    clearTimeout(thankYouTimeout)
    thankYouTimeout = undefined
  }

  const overlay = document.querySelector(".form-overlay")
  if (overlay) {
    overlay.classList.remove("form-over-lay--is-visible")
    
  }

  const thankYou = document.querySelector(".thank-you")
  if (thankYou) thankYou.classList.remove("thank-you--visible")
}

function showContactFeedback(message) {
  const thankYou = document.querySelector(".thank-you-message")
  if (thankYou) {
    thankYou.textContent = message
  }
}

const contactForm = document.querySelector(".form-content")
if (contactForm) {
  contactForm.addEventListener("submit", async function (event) {
    event.preventDefault()

    const thankYou = document.querySelector(".thank-you")
    showContactFeedback("Sending your message...")
    if (thankYou) thankYou.classList.add("thank-you--visible")

    const userValues = {
      petId: event.target.dataset.id,
      name: document.querySelector("#name").value,
      email: document.querySelector("#email").value,
      secret: document.querySelector("#secret").value,
      comment: document.querySelector("#comment").value,
    }

    try {
      const response = await fetch("/submit-contact", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(userValues)
      })

      const contentType = response.headers.get("content-type") || ""
      const message = contentType.includes("application/json")
        ? (await response.json()).message
        : await response.text()

      if (!response.ok) {
        showContactFeedback(message || "Sorry, your message could not be sent.")
        return
      }

      showContactFeedback(message)
      event.target.reset()
      thankYouTimeout = setTimeout(closeOverlay, 3000)
    } catch (error) {
      console.error("Contact submission failed:", error)
      showContactFeedback("Sorry, your message could not be sent. Please try again.")
    }
  })
}

start()