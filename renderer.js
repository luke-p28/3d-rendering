/*
Handles raycasting between multiple objects in the scene

Arguments:
- originX, originY, originZ: The starting coordinates of the ray
- dirX, dirY, dirZ: How much the ray moves in each direction
- distance: If provided, resizes the ray to be this length
- objects: An array of objects raycast individually
*/
function RaycastMultiple(originX, originY, originZ, dirX, dirY, dirZ, distance = null, objects) {

    // Stores all hits detected
    let hits = [];

    // Loops through all objects
    for (const object of objects) {

        // Performs a raycast against the object
        const hit = object.Raycast(originX, originY, originZ, dirX, dirY, dirZ, distance);

        // If there are some hits, adds them to the list of hits
        if (hit !== null) {

            // Each hit is an array of hits, so we need to loop through them
            hit.forEach((h) => {

                // If the hit is not null, adds it to the list of hits
                if (h !== null)
                    hits.push(h);
            });
        }
    }
    // If no hits were detected, returns null
    if (hits.length == 0)
        return null;

    // Otherwise, sorts the hits by distance and returns them
    return hits.sort((a, b) => a[0] - b[0]);
}

/*
Handles collision detection between a cylinder and multiple objects in the scene

Arguments:
- originX, originY, originZ: The coordinates of bottom center of the cylinder
- radius: The radius of the cylinder
- height: The height of the cylinder
- objects: An array of objects to check for collision against
*/
function CyliderCollisionMultiple(originX, originY, originZ, radius, height, objects) {

    // Stores all hits detected
    let hits = [];

    // Loops through all objects
    for (const object of objects) {

        // Checks for collision against the object
        const hit = object.CollidesWithCylinder(originX, originY, originZ, radius, height);

        // If there are some hits, adds them to the list of hits
        if (hit !== null) {

            // Each hit is an array of hits, so we need to loop through them
            hit.forEach(h => {

                // If the hit is not null, adds it to the list of hits
                if (h !== null)
                    hits.push(h);
            });
        }
    }

    // If no hits were detected, returns null
    if (hits.length == 0)
        return null;

    // Otherwise, returns the list of hits
    return hits;
}

// Calculates the dot product of two 3D vectors
function DotProduct(ax, ay, az, bx, by, bz) {
    return ax * bx + ay * by + az * bz;
}

/*
Renderer Class used to manage and render all shapes

Constructor Arguments:
- canvas: The HTML canvas element to render to
*/
class Renderer {
    // Class settings for the renderer
    screenDistance = 5;
    screenWidth = 10;
    screenHeight = 10;

    constructor(canvas) {

        // Saves the canvas and creates the drawing context
        this.canvas = canvas;
        this.drawer = canvas.getContext("2d");

        // Initializes the list of shapes and ID counter
        this.shapes = [];
        this.idCounter = 0;
    }

    // Returns the next available unique ID for faces
    AssignID() {
        ++this.idCounter;
        return this.idCounter - 1;
    }

    // Converts world coordinates to screen coordinates
    WorldToScreen(x, y, z) {

        // Calculates the x slope and uses it to find the screen x coordinate
        let screenX = (x / z) * this.screenDistance / this.screenWidth * this.canvas.width + this.canvas.width / 2;

        // Calculates the y slope and uses it to find the screen y coordinate
        let screenY = -(y / z) * this.screenDistance / this.screenHeight * this.canvas.height + this.canvas.height / 2;

        // Returns the final coordinates
        return [screenX, screenY];
    }

    /*
    Clips a line to not go behind the camera

    Arguments:
    - startX, startY, startZ: The starting coordinates of the line (should be in front of the camera)
    - endX, endY, endZ: The ending coordinates of the line (should be behind the camera)

    Returns:
    - The new end coordinates of the line, clipped to just in front of the camera
    */
    ClipLine(startX, startY, startZ, endX, endY, endZ) {

        // If the start is also behind the camera, throws an error
        if (startZ <= 0) {
            console.log("Arguments:", startX, startY, startZ, endX, endY, endZ);
            throw new Error("Cannot clip line behind the camera");
        }

        // Calculates how much of the line is in front of the camera
        const percentageRemaining = (0.001 - startZ) / (endZ - startZ);

        // Takes that percentage of the other coordinates to find the new end point
        endX = startX + (endX - startX) * percentageRemaining;
        endY = startY + (endY - startY) * percentageRemaining;
        // Line stops just in front of the camera to avoid division by zero
        endZ = 0.001;

        // Returns the new end point
        return [endX, endY, endZ];
    }

    /*
    Draws a line on the canvas between two world coordinates (DEPRECATED)

    Arguments:
    - startX, startY, startZ: The starting coordinates of the line
    - endX, endY, endZ: The ending coordinates of the line

    Returns: None
    */
    RenderLine(startX, startY, startZ, endX, endY, endZ) {

        // Begins a new path for the line
        this.drawer.beginPath();

        // Converts the world coordinates to relative coordinates
        // This takes into account the camera position and rotation
        [startX, startY, startZ] = this.WorldToRelative(startX, startY, startZ);
        [endX, endY, endZ] = this.WorldToRelative(endX, endY, endZ);

        // If both points are behind the camera, does not render the line
        if (startZ <= 0 && endZ <= 0) {
            return;
        }

        // If one point is behind the camera, clips the line to just in front of the camera
        if (startZ <= 0 || endZ <= 0) {

            // Clips the line based on which point is behind the camera
            if (startZ <= 0) {
                // If the start is behind the camera, arguments are reversed
                [startX, startY, startZ] = this.ClipLine(endX, endY, endZ, startX, startY, startZ);
            } else {
                // If the end is behind the camera, arguments are normal
                [endX, endY, endZ] = this.ClipLine(startX, startY, startZ, endX, endY, endZ);
            }
        }

        // Converts the world coordinates to screen coordinates
        const [screenStartX, screenStartY] = this.WorldToScreen(startX, startY, startZ);
        const [screenEndX, screenEndY] = this.WorldToScreen(endX, endY, endZ);

        // Moves to the start point without drawing
        this.drawer.moveTo(screenStartX, screenStartY);

        // Draws a line to the end point
        this.drawer.lineTo(screenEndX, screenEndY);

        // Strokes the line to render it on the canvas
        this.drawer.stroke();
    }

    /*
    Renders a polygon defined by a list of world coordinates, optionally filling it with a color

    Arguments:
    - points: An array of coordinates that make up the polygon (like [x1, y1, z1, x2, y2, z2, ...])
    - fill: An optional color to fill the polygon with (default is null, meaning no fill)

    Returns: None
    */
    RenderPolygon(points, fill = null) {

        // Begins a new path for the polygon
        this.drawer.beginPath();

        // Tracks whether the first point has been processed
        let firstPoint = true;

        // Function to draw to a point, including when it's the first point
        function DrawTo(x, y, z) {

            // In both cases, converts the world coordinates to screen coordinates and uses them to draw
            if (firstPoint) {
                // If it's the first point, moves to it without drawing
                const [screenX, screenY] = this.WorldToScreen(x, y, z);
                this.drawer.moveTo(screenX, screenY);

                // Also marks that the first point has been processed
                firstPoint = false;
            } else {
                // If it's not the first point, draws a line to it
                const [screenX, screenY] = this.WorldToScreen(x, y, z);
                this.drawer.lineTo(screenX, screenY);
            }
        }

        // Allows the function to access the "this" object (the renderer)
        DrawTo = DrawTo.bind(this);

        // Loops through all points in the polygon, three at a time
        for (let i = 0; i < points.length; i += 3) {

            // Converts the world coordinates to relative coordinates
            let [x, y, z] = this.WorldToRelative(points[i], points[i + 1], points[i + 2]);

            // Also gets the previous point for clipping
            let [prevX, prevY, prevZ] = this.WorldToRelative(points[i - 3], points[i - 2], points[i - 1]);

            // If the point is behind the camera, clips it
            if (z <= 0) {

                // Converts the next point to relative coordinates for clipping
                const [nextX, nextY, nextZ] = this.WorldToRelative(points[i + 3], points[i + 4], points[i + 5]);

                // If both the next and previous points are in front of the camera,
                // creates an additional line segment to connect them
                if (nextZ !== undefined && nextZ >= 0 && prevZ !== undefined && prevZ >= 0) {
                    const [firstX, firstY, firstZ] = this.ClipLine(prevX, prevY, prevZ, x, y, z);
                    DrawTo(firstX, firstY, firstZ);
                    const [secondX, secondY, secondZ] = this.ClipLine(nextX, nextY, nextZ, x, y, z);
                    DrawTo(secondX, secondY, secondZ);
                    continue;
                }

                // Otherwise, a maximum of one line is drawn
                if (nextZ !== undefined && nextZ >= 0) {
                    // If the next point is in front and the previous point behind,
                    // clips from the next point to this point
                    [x, y, z] = this.ClipLine(nextX, nextY, nextZ, x, y, z);
                } else if (prevZ !== undefined && prevZ >= 0) {
                    // If the previous point is in front and the next point behind,
                    // clips from the previous point to this point
                    [x, y, z] = this.ClipLine(prevX, prevY, prevZ, x, y, z);
                } else {
                    // If both points are behind the camera, skips this point
                    continue;
                }
            }

            // Handles one point being drawn
            DrawTo(x, y, z);
        }

        // If there is a fill, applies it
        if (fill !== null) {
            this.drawer.fillStyle = fill;
            this.drawer.fill();
        }

        // Strokes the polygon to render it on the canvas
        this.drawer.stroke();
    }

    // Performs a raycast against all shapes in the renderer
    Raycast(originX, originY, originZ, dirX, dirY, dirZ, distance = null) {
        return RaycastMultiple(originX, originY, originZ, dirX, dirY, dirZ, distance, this.shapes);
    }

    // Checks for collision between a cylinder and all shapes in the renderer
    CollidesWithCylinder(originX, originY, originZ, radius, height) {
        return CyliderCollisionMultiple(originX, originY, originZ, radius, height, this.shapes);
    }

    /*
    Clears the canvas and updates the camera view based on position and rotation

    Arguments:
    - x, y, z: The position of the camera in world coordinates
    - r: The rotation of the camera in radians
    */
    Refresh(x, y, z, r) {

        // Clears the canvas
        this.drawer.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // Defines the WorldToRelative function for converting world coordinates to relative coordinates
        function WorldToRelative(oldX, oldY, oldZ) {
            // First accounts for position
            const relativeX = oldX - x;
            const relativeY = oldY - y;
            const relativeZ = oldZ - z;

            // Then uses trigonometry to account for rotation

            // Gets the current angle of the point from the camera
            const currentAngle = Math.atan2(relativeX, relativeZ);

            // Uses the Pythagorean theorem to get the distance from the camera
            const distance = Math.sqrt(relativeX * relativeX + relativeZ * relativeZ);

            // Adds the rotation to the angle and converts it back to coordinates
            const newX = Math.sin(currentAngle + r) * distance;
            const newZ = Math.cos(currentAngle + r) * distance;

            // Returns the new relative coordinates
            return [newX, relativeY, newZ];
        }

        // Saves the function in an instance variable for use elsewhere
        this.WorldToRelative = WorldToRelative;
    }
}

// Exports the Renderer class as the default export
export default Renderer;

// Also exports the helper functions for use elsewhere
export { RaycastMultiple, CyliderCollisionMultiple, DotProduct };