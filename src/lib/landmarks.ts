// Indices into MediaPipe's 478-point face mesh. "Left" and "right" are the
// person's own left and right.

export const CHEEK_RIGHT = [117, 118, 50, 205, 187, 123];
export const CHEEK_LEFT = [346, 347, 280, 425, 411, 352];
export const FOREHEAD = [109, 10, 338, 337, 151, 108];
export const CHIN = [208, 199, 428, 377, 152, 148];
export const LOWER_LIP = [
  61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 324, 318, 402, 317, 14, 87, 178, 88, 95,
];

export const LIPS_OUTER = [
  61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146,
];
export const LIPS_INNER = [
  78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95,
];

export const BROW_RIGHT = [70, 63, 105, 66, 107, 55, 65, 52, 53, 46];
export const BROW_LEFT = [300, 293, 334, 296, 336, 285, 295, 282, 283, 276];

export const EYE_RIGHT = [
  33, 246, 161, 160, 159, 158, 157, 173, 133, 155, 154, 153, 145, 144, 163, 7,
];
export const EYE_LEFT = [
  263, 466, 388, 387, 386, 385, 384, 398, 362, 382, 381, 380, 374, 373, 390, 249,
];

/** The outline of the face, in order. */
export const FACE_OVAL = [
  10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148,
  176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109,
];

/** Center first, then four points on the edge. */
export const IRIS_RIGHT = [468, 469, 470, 471, 472];
export const IRIS_LEFT = [473, 474, 475, 476, 477];

export const CHIN_TIP = 152;
export const FACE_TOP = 10;
export const FACE_SIDE_RIGHT = 234;
export const FACE_SIDE_LEFT = 454;
