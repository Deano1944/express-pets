const validator = require("validator")
const nodemailer = require("nodemailer")
const sanitizeHtml = require("sanitize-html")
const { ObjectId } = require("mongodb")
const petsCollection = require("../db").db().collection("pets")
const contactsCollection = require("../db").db().collection("contacts")
const sanitizeOptions = {
  allowedTags: [],
  allowedAttributes: {}
}

exports.submitContact = async function(req, res ) {
  try {
    if (typeof req.body.secret !== "string" || req.body.secret.trim().toUpperCase() !== "PUPPY") {
      console.log("Possible spam detected")
      return res.status(400).json({ message: "Sorry incorrect answer in what is baby dog called. Please try again!" })
    }
    if (typeof req.body.name !== "string") {
      req.body.name = ""
    }
   
    if (typeof req.body.email !== "string") {
      req.body.email = ""
    }

    if (typeof req.body.comment !== "string") {
      req.body.comment = ""
    }
   
    if (!validator.isEmail(req.body.email)) {
      console.log("Invalid email address")
      return res.status(400).json({ message: "Sorry, you entered an invalid email address. Please try again." })
    }

    if (!ObjectId.isValid(req.body.petId)) {
      console.log("invalid id detected")
      return res.status(400).json({ message: "Sorry incorrect pet ID called. Please try again!" })
    }
    req.body.petId = new ObjectId(req.body.petId)
    const doesPetExist = await petsCollection.findOne({ _id: req.body.petId })
    if (!doesPetExist) {
      console.log("Pet does not exist")
      return res.status(404).json({ message: "Sorry, the pet you are trying to contact does not exist." })
    }


    const ourObject = {
      petId: req.body.petId,
      name: sanitizeHtml(req.body.name, sanitizeOptions),
      email: sanitizeHtml(req.body.email, sanitizeOptions),
      comment: sanitizeHtml(req.body.comment, sanitizeOptions)
    }

    const insertResult = await contactsCollection.insertOne(ourObject)
    console.log("Contact saved to MongoDB:", insertResult.insertedId)

    const transport = nodemailer.createTransport({
      host: "sandbox.smtp.mailtrap.io",
      port: 2525,
      auth: {
        user: process.env.MAILTRAPUSERNAME,
        pass: process.env.MAILTRAPPASSWORD
      }
    })

    
    await transport.sendMail({
      to: ourObject.email,
      from: "petadoption@localhost",
      subject: `Thank you for your interest in ${doesPetExist.name}`,
      html: `<h3 style="color: purple; font-size: 30px; font-weight: normal;">Thank you!</h3>
      <p>We appreciate your interest in ${doesPetExist.name} and one of our staff members will out to you shortly! Below is copy of the the message you sent us for your personal records:</p>
      <p><em>${ourObject.comment}</em></p>`
    })

    await new Promise(resolve => setTimeout(resolve, 20 * 1000))
    

    await transport.sendMail({
      to: "petadoption@localhost",
      from: "petadoption@localhost",
      subject: `Someone is interested in ${doesPetExist.name}`,
      html: `<h3 style="color: purple; font-size: 30px; font-weight: normal;">New Contact!</h3>
      <p>Name: ${ourObject.name}<br>
      Pet Interested In: ${doesPetExist.name}<br>
      Email: ${ourObject.email}<br>
      Message: ${ourObject.comment}
      </p>`

    })
    
    return res.send("Thank you for reaching out.")
  
  } catch (error) {
    
    console.error("Contact submission failed:", error)
    return res.status(500).json({ message: "Sorry, your message could not be sent. Please try again later." })
  }
}
exports.viewPetContacts = async (req, res) => {  
  
  if (!ObjectId.isValid(req.params.id)) {
    console.log("Invalid pet ID detected")
    return res.redirect("/")
  }

  const pet = await petsCollection.findOne({ _id: new ObjectId(req.params.id) })//.toArray()
  if (!pet) {
    console.log("Pet does not exist")
        return res.redirect("/")
  }
  const contacts = await contactsCollection.find({petId: new ObjectId(req.params.id)}).toArray()
  res.render("pet-contacts", {contacts, pet})
}