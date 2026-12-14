const Comment = require("../models/Comment");

/* 
POST /api/posts/:id/images
Adds uploaded to S3 to the database
*/
exports.createImageForComment = async (req, res) => {
  const { id } = req.params; // Comment ID
  const images = [];

  req.files.forEach((file) => {
    const promise = Comment.attachImage({
      comment_id: id,
      img_name: file.key,
      img_src: file.location,
    });
    images.push(promise);
  });

  Promise.all(images)
    .then((imageInformation) => {
      res.send(imageInformation)
    })
    .catch((error) => {
      console.error(error);
    });
};

/* 
GET /api/posts/:id/images
Returns an array of all images for a specific post
*/
exports.getImages = async (req, res) => {
  const commentId = req.params.id;
  try {
    const images = await Comment.listImages(commentId);
    res.send(images);
  } catch (error) {
    res.send({ Error: error.message });
  }
};

/*
DELETE api/posts/:id
Removes an image(s) from S3 and the Database
*/
exports.deleteImages = async (req, res) => {
  const { userId } = req.session;
  const commentId = req.params.id;
  const images = req.body;

  try {
    // Verify user owns the comment
    const isUserAuthor = await Comment.verifyCommentOwnership(commentId, userId);
    if (!isUserAuthor) {
      return res.status(403).send({ message: "Unauthorized." });
    }

    // Removes each image from S3 and the database
    await Comment.deleteImage(images);

    res.status(200).send({
      message: "Images successfully deleted",
      deletedImages: images,
    });
  } catch (error) {
    console.error(error);
    res.status(500).send({ message: "Failed to delete images." });
  }
};
