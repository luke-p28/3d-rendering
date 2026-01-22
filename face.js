/* 
Face class, used to represent a single face of a cube.

Constructor arguments:
- renderer: A Renderer object, used to render the face.
- lowX, lowY, lowZ: The coordinates of the corner of the face with the lowest coordinates.
- width, height, depth: The dimensions of the face. One and only one can be zero.
- color: The color of the face. If not provided, the face will not be filled.
*/
class Face {
    constructor(renderer, lowX = 0, lowY = 0, lowZ = 0, width = 1, height = 1, depth = 0, color = null) {
        // Get a unique ID for this face from the renderer
        this.id = renderer.AssignID();

        // Save instance variables
        this.renderer = renderer;
        this.lowX = lowX;
        this.lowY = lowY;
        this.lowZ = lowZ;
        this.width = width;
        this.height = height;
        this.depth = depth;
        this.color = color;

        // Validate the number of dimensions
        let numDimensions = 0;
        if (width !== 0) numDimensions++;
        if (height !== 0) numDimensions++;
        if (depth !== 0) numDimensions++;
        if (numDimensions !== 2) {
            throw new Error("A face must have exactly two non-zero dimensions");
        }
    }

    /*
    Casts a ray between the two coordinates and returns a raycast hit if it hits the face

    Arguments:
    - originX, originY, originZ: The starting position of the ray.
    - dirX, dirY, dirZ: How much the ray moves in each direction.
    - distance: If provided, stretches or shrinks the direction vector to this length.

    Returns:
    - An array with a raycast hit if the ray hits the face, or null otherwise.

    Raycast hit format:
    [distance to hit, normalX, normalY, normalZ, face]
    */
    Raycast(originX, originY, originZ, dirX, dirY, dirZ, distance = null) {
        // If a distance is provided, sets the direction vector to that length
        if (distance !== null) {
            // Calculates magnitude with Pythagorean theorem
            const magnitude = Math.sqrt(dirX * dirX + dirY * dirY + dirZ * dirZ);

            // Uses magnitude to scale direction vector to desired length
            dirX = dirX / magnitude * distance;
            dirY = dirY / magnitude * distance;
            dirZ = dirZ / magnitude * distance;
        }

        // Handles raycasting for each face orientation
        if (this.width === 0) {
            // Handles face with width 0

            // Calculates percentage of the ray remaining after it is clipped to the face
            const percentageRemaining = (this.lowX - originX) / dirX;

            // If the plane is out of reach or behind the origin, returns null
            if (percentageRemaining < 0 || percentageRemaining >= 1) {
                return null;
            }

            // Calculates the other coordinates at the same point
            const y = originY + dirY * percentageRemaining;
            const z = originZ + dirZ * percentageRemaining;

            // Checks for a collision
            if (y >= this.lowY && y <= this.lowY + this.height && z >= this.lowZ && z <= this.lowZ + this.depth) {
                // If there is a collision, caluculates the distance and returns the hit
                return [[Math.sqrt(percentageRemaining * percentageRemaining * ((dirX * dirX) + (dirY * dirY) + (dirZ * dirZ))), 1, 0, 0, this]];
            } else {
                // If there is no collision, returns null
                return null;
            }
        } else if (this.height === 0) {
            // Handles face with height 0

            // Calculates percentage of the ray remaining after it is clipped to the face
            const percentageRemaining = (this.lowY - originY) / dirY;

            // If the plane is out of reach or behind the origin, returns null
            if (percentageRemaining < 0 || percentageRemaining >= 1) {
                return null;
            }

            // Calculates the other coordinates at the same point
            const x = originX + dirX * percentageRemaining;
            const z = originZ + dirZ * percentageRemaining;

            // Checks for a collision
            if (x >= this.lowX && x <= this.lowX + this.width && z >= this.lowZ && z <= this.lowZ + this.depth) {
                // If there is a collision, caluculates the distance and returns the hit
                return [[Math.sqrt(percentageRemaining * percentageRemaining * ((dirX * dirX) + (dirY * dirY) + (dirZ * dirZ))), 0, 1, 0, this]];
            } else {
                // If there is no collision, returns null
                return null;
            }
        } else {
            // Handles face with depth 0

            // Calculates percentage of the ray remaining after it is clipped to the face
            const percentageRemaining = (this.lowZ - originZ) / dirZ;

            // If the plane is out of reach or behind the origin, returns null
            if (percentageRemaining < 0 || percentageRemaining >= 1) {
                return null;
            }

            // Calculates the other coordinates at the same point
            const x = originX + dirX * percentageRemaining;
            const y = originY + dirY * percentageRemaining;

            // Checks for a collision
            if (x >= this.lowX && x <= this.lowX + this.width && y >= this.lowY && y <= this.lowY + this.height) {
                // If there is a collision, caluculates the distance and returns the hit
                return [[Math.sqrt(percentageRemaining * percentageRemaining * ((dirX * dirX) + (dirY * dirY) + (dirZ * dirZ))), 0, 0, 1, this]];
            } else {
                // If there is no collision, returns null
                return null;
            }
        }
    }

    /*
    Checks if the face collides with a given cylinder.
    Used to check player collisions.

    Arguments:
    - originX, originY, originZ: The coordinates of the bottom center of the cylinder.
    - radius: The radius of the cylinder.
    - height: The height of the cylinder.

    Returns:
    - An array with a collision hit if the cylinder collides with the face, or null otherwise.

    Collision hit format:
    [pushDistance, normalX, normalY, normalZ, face]
    */
    CollidesWithCylinder(originX, originY, originZ, radius, height) {
        // Handles collision for each face orientation
        if (this.width === 0) {
            // Handles face with width 0

            // Quick check to see if the cylinder is out of range in the X axis
            if (originX + radius < this.lowX || originX - radius > this.lowX) {
                return null;
            }

            // Quick check to see if the cylinder is out of range in the Y axis
            // (Stops collisions at the top and bottom to minimize getting caught on edges)
            if (originY + height < this.lowY + 0.05 || originY > this.lowY + this.height - 0.05) {
                return null;
            }

            // Quick check to see if the cylinder is out of range in the Z axis
            if (originZ + radius < this.lowZ || originZ - radius > this.lowZ + this.depth) {
                return null;
            }

            // Calculates the distance in the Z axis from the cylinder to the face
            const distZ = Math.sign(this.lowZ - originZ) * Math.min(Math.abs(originZ - this.lowZ), Math.abs(originZ - (this.lowZ + this.depth)));

            // Checks for a collision with the center line of the cylinder
            if (originZ > this.lowZ && originZ < this.lowZ + this.depth) {
                // If the cylinder's center collides, returns the collision hit

                // If the cylinder is penetrating abnormaly deeply, pushes it out the top or bottom
                if (radius - Math.abs(this.lowX - originX) > radius / 3) {
                    return [[-Math.sign(originY - this.lowY - this.height / 2) * Math.min(Math.abs(originY - this.lowY - this.height), Math.abs((originY + height) - this.lowY)), 0, 1, 0, this]];
                }

                // Otherwise, pushes it out the side
                return [[Math.sign(this.lowX - originX) * (radius - Math.abs(this.lowX - originX)), 1, 0, 0, this]];
            }

            // Checks for a collision with the edge of the cylinder (not the center line)
            if (Math.sqrt(radius * radius - distZ * distZ) >= Math.abs(originX - this.lowX)) {
                // If there is a collision, calculates the distance and returns the hit

                // Calculates the distance in the X axis from the cylinder to the face
                const distX = this.lowX - originX;

                // Calculates the total distance using Pythagorean theorem
                const magnitude = Math.sqrt(distX * distX + distZ * distZ);

                // If the cylinder is penetrating abnormaly deeply, pushes it out the top or bottom
                if (radius - magnitude > radius / 3) {
                    return [[-Math.sign(originY - this.lowY - this.height / 2) * Math.min(Math.abs(originY - this.lowY - this.height), Math.abs((originY + height) - this.lowY)), 0, 1, 0, this]];
                }

                // Otherwise, pushes it out the side
                return [[(radius - magnitude), distX / magnitude, 0, distZ / magnitude, this]];
            }

            // If no valid collision is found, returns null
            return null;
        } else if (this.depth === 0) {
            // Handles face with depth 0

            // Quick check to see if the cylinder is out of range in the Z axis
            if (originZ + radius < this.lowZ || originZ - radius > this.lowZ) {
                return null;
            }

            // Quick check to see if the cylinder is out of range in the Y axis
            // (Stops collisions at the top and bottom to minimize getting caught on edges)
            if (originY + height < this.lowY + 0.05 || originY > this.lowY + this.height - 0.05) {
                return null;
            }

            // Quick check to see if the cylinder is out of range in the X axis
            if (originX + radius < this.lowX || originX - radius > this.lowX + this.width) {
                return null;
            }

            // Calculates the distance in the X axis from the cylinder to the face
            const distX = Math.sign(this.lowX - originX) * Math.min(Math.abs(originX - this.lowX), Math.abs(originX - (this.lowX + this.width)));

            // Checks for a collision with the center line of the cylinder
            if (originX > this.lowX && originX < this.lowX + this.width) {
                // If the cylinder's center collides, returns the collision hit

                // If the cylinder is penetrating abnormaly deeply, pushes it out the top or bottom
                if (radius - Math.abs(this.lowZ - originZ) > radius / 3) {
                    return [[-Math.sign(originY - this.lowY - this.height / 2) * Math.min(Math.abs(originY - this.lowY - this.height), Math.abs((originY + height) - this.lowY)), 0, 1, 0, this]];
                }

                // Otherwise, pushes it out the side
                return [[Math.sign(this.lowZ - originZ) * (radius - Math.abs(this.lowZ - originZ)), 0, 0, 1, this]];
            }

            // Checks for a collision with the edge of the cylinder (not the center line)
            if (Math.sqrt(radius * radius - distX * distX) >= Math.abs(originZ - this.lowZ)) {
                // If there is a collision, calculates the distance and returns the hit

                // Calculates the distance in the Z axis from the cylinder to the face
                const distZ = this.lowZ - originZ;

                // Calculates the total distance using Pythagorean theorem
                const magnitude = Math.sqrt(distX * distX + distZ * distZ);

                // If the cylinder is penetrating abnormaly deeply, pushes it out the top or bottom
                if (radius - magnitude > radius / 3) {
                    return [[-Math.sign(originY - this.lowY - this.height / 2) * Math.min(Math.abs(originY - this.lowY - this.height), Math.abs((originY + height) - this.lowY)), 0, 1, 0, this]];
                }

                // Otherwise, pushes it out the side
                return [[(radius - magnitude), distX / magnitude, 0, distZ / magnitude, this]];
            }

            // If no valid collision is found, returns null
            return null;
        } else {
            // Handles face with height 0

            // Quick check to see if the cylinder is out of range in the X axis
            if (originX + radius < this.lowX || originX - radius > this.lowX + this.width) {
                return null;
            }

            // Quick check to see if the cylinder is out of range in the Z axis
            if (originZ + radius < this.lowZ || originZ - radius > this.lowZ + this.depth) {
                return null;
            }

            // Quick check to see if the cylinder is out of range in the Y axis
            // (No buffer applied to top and bottom since face is horizontal)
            if (originY + height < this.lowY || originY > this.lowY) {
                return null;
            }

            // Checks for a collision where the center of the cylinder is in the face
            if (originX > this.lowX && originX < this.lowX + this.width && originZ > this.lowZ && originZ < this.lowZ + this.depth) {
                return [[Math.sign(originY - this.lowY) * Math.min(Math.abs(originY - this.lowY), Math.abs((originY + height) - this.lowY)), 0, 1, 0, this]];
            }

            // Checks for a collision where a center line of the cylinder is in range of the face
            if (originX > this.lowX && originX < this.lowX + this.width  // X is within bounds
                && (originZ + radius >= this.lowZ || originZ - radius <= this.lowZ + this.depth) // and Z is in bounds with radius added
                || originZ > this.lowZ && originZ < this.lowZ + this.depth // Or, Z is within bounds
                && (originX + radius >= this.lowX || originX - radius <= this.lowX + this.width) // and X is in bounds with radius added
            ) {
                // Returns final hit with calculated Y push
                return [[Math.sign(originY - this.lowY) * Math.min(Math.abs(originY - this.lowY), Math.abs((originY + height) - this.lowY)), 0, 1, 0, this]];
            }

            // Calculates distance from cylinder to face in X axis
            const disX = Math.min(Math.abs(originX - this.lowX), Math.abs(originX - (this.lowX + this.width)));

            // Checks for a collision with the edge of the cylinder (not the center line)
            if (disX < radius) {
                // Calculates distance from cylinder to face in Z axis
                const distZ = Math.min(Math.abs(originZ - this.lowZ), Math.abs(originZ - (this.lowZ + this.depth)));

                // If there is a collision, calculates the distance and returns the hit
                if (Math.sqrt(radius * radius - disX * disX) >= distZ) {
                    return [[Math.sign(originY - this.lowY) * Math.min(Math.abs(originY - this.lowY), Math.abs((originY + height) - this.lowY)), 0, 1, 0, this]];
                }
            }

            // If no valid collision is found, returns null
            return null;
        }
    }

    /*
    Renders the face to the screen.

    Arguments: None

    Returns: None
    */
    Render() {
        // Renders the face based on its orientation
        if (this.width === 0) {
            // Handles face with width 0
            this.renderer.RenderPolygon([
                this.lowX, this.lowY, this.lowZ, // bottom back
                this.lowX, this.lowY + this.height, this.lowZ, // top back
                this.lowX, this.lowY + this.height, this.lowZ + this.depth, // top front
                this.lowX, this.lowY, this.lowZ + this.depth, // bottom front
                this.lowX, this.lowY, this.lowZ // back to bottom back to close square
            ], this.color); // passes color to fill the face
        } else if (this.height === 0) {
            this.renderer.RenderPolygon([
                this.lowX, this.lowY, this.lowZ, // back left
                this.lowX + this.width, this.lowY, this.lowZ, // back right
                this.lowX + this.width, this.lowY, this.lowZ + this.depth, // front right
                this.lowX, this.lowY, this.lowZ + this.depth, // front left
                this.lowX, this.lowY, this.lowZ // back left to close square
            ], this.color); // passes color to fill the face
        } else {
            // Handles face with depth 0
            this.renderer.RenderPolygon([
                this.lowX, this.lowY, this.lowZ, // bottom left
                this.lowX + this.width, this.lowY, this.lowZ, // bottom right
                this.lowX + this.width, this.lowY + this.height, this.lowZ, // top right
                this.lowX, this.lowY + this.height, this.lowZ, // top left
                this.lowX, this.lowY, this.lowZ // bottom left to close square
            ], this.color); // passes color to fill the face
        }
    }
}

// Exports the Face class as the default export
export default Face;