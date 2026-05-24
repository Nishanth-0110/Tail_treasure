const express = require("express")
const router = express.Router()
const { ensureAuthenticated, isAdmin, isSeller, isAdminCoAdminOrSeller } = require("../middleware/auth")
const petController = require("../controllers/petController")
const { petUpload } = require("../middleware/upload")
const multer = require("multer")
const Pet = require("../models/Pet")

// Multer error handling middleware
const handleMulterError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ success: false, errors: [err.message] })
  }
  if (err) {
    return res.status(400).json({ success: false, errors: [err.message] })
  }
  next()
}

// Helper to safely escape XML characters
function escapeXml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;")
}

// Get all pets
router.get("/", petController.getAllPets)

// Search pets
router.get("/search", petController.searchPets)

// Get pet create form
router.get("/new", ensureAuthenticated, isAdminCoAdminOrSeller, petController.getCreatePetForm)

// Create new pet
router.post(
  "/",
  ensureAuthenticated,
  isAdminCoAdminOrSeller,
  petUpload.array("images", 5),
  handleMulterError,
  petController.createPet,
)

// Get featured pets XML feed
router.get("/featured.xml", async (req, res) => {
  try {
    const pets = await Pet.find({ status: "available" })
      .sort({ createdAt: -1 })
      .limit(5)
      .select("name breed age mainImage")

    const items = pets
      .map(
        (p) =>
          `<pet><id>${p._id}</id><name>${escapeXml(p.name)}</name><breed>${escapeXml(
            p.breed,
          )}</breed><age>${p.age ?? ""}</age><image>${escapeXml(p.mainImage)}</image></pet>`,
      )
      .join("")

    const xml = `<?xml version="1.0" encoding="UTF-8"?><pets>${items}</pets>`
    res.type("application/xml").send(xml)
  } catch (err) {
    console.error("[v0] Error building featured pets XML:", err)
    res
      .status(500)
      .type("application/xml")
      .send('<?xml version="1.0" encoding="UTF-8"?><error>Failed to get featured pets</error>')
  }
})

// Get pet by ID
router.get("/:id", petController.getPetById)

// Get pet edit form
router.get("/:id/edit", ensureAuthenticated, isAdminCoAdminOrSeller, petController.getEditPetForm)

// Update pet
router.put(
  "/:id",
  ensureAuthenticated,
  isAdminCoAdminOrSeller,
  petUpload.array("images", 10),
  handleMulterError,
  petController.updatePet,
)

// Delete pet
router.delete("/:id", ensureAuthenticated, isAdminCoAdminOrSeller, petController.deletePet)

// Get adoption application form
router.get("/:petId/adopt", ensureAuthenticated, petController.getAdoptionForm)

// Submit adoption application
router.post("/:petId/adopt", ensureAuthenticated, petController.submitAdoptionApplication)

module.exports = router
