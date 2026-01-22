// Imports the Face class
import Face from "./face.js";

// Imports the functions allowing for raycasting and collision detection with multiple faces
import { RaycastMultiple, CyliderCollisionMultiple } from "./renderer.js";

/*
Rect Class which represents a rectangular prism made up of 6 faces

Constructor Arguments:
- renderer: The Renderer object responsible for rendering the shapes
- lowX, lowY, lowZ: The coordinates of the corner of the rectangle with the lowest coordinates
- highX, highY, highZ: The coordinates of the corner of the rectangle with the highest coordinates
- color: The fill color of the rectangle's faces (default is null, meaning no fill)
*/
class Rect {
    constructor(renderer, lowX, lowY, lowZ, highX, highY, highZ, color = null) {

        // Saves the constructor arguments as instance variables
        this.renderer = renderer;
        this.lowX = lowX;
        this.lowY = lowY;
        this.lowZ = lowZ;
        this.highX = highX;
        this.highY = highY;
        this.highZ = highZ;

        //Adds this rectangle to the renderer's list of shapes
        renderer.shapes.push(this);

        // Creates the 6 faces of the rectangle
        this.faces = [
            // Left face
            new Face(this.renderer, this.lowX, this.lowY, this.lowZ, 0, this.highY - this.lowY, this.highZ - this.lowZ, color),
            // Right face
            new Face(this.renderer, this.highX, this.lowY, this.lowZ, 0, this.highY - this.lowY, this.highZ - this.lowZ, color),
            // Bottom face
            new Face(this.renderer, this.lowX, this.lowY, this.lowZ, this.highX - this.lowX, 0, this.highZ - this.lowZ, color),
            // Top face
            new Face(this.renderer, this.lowX, this.highY, this.lowZ, this.highX - this.lowX, 0, this.highZ - this.lowZ, color),
            // Back face
            new Face(this.renderer, this.lowX, this.lowY, this.lowZ, this.highX - this.lowX, this.highY - this.lowY, 0, color),
            // Front face
            new Face(this.renderer, this.lowX, this.lowY, this.highZ, this.highX - this.lowX, this.highY - this.lowY, 0, color)
        ];
    }

    // Renders all faces of the rectangle
    Render() {
        this.faces.forEach(face => {
            face.Render();
        });
    }

    // Performs a raycast against all faces of the rectangle
    Raycast(originX, originY, originZ, dirX, dirY, dirZ, distance = null) {
        return RaycastMultiple(originX, originY, originZ, dirX, dirY, dirZ, distance, this.faces);
    }

    // Checks for collision between a cylinder and all faces of the rectangle
    CollidesWithCylinder(originX, originY, originZ, radius, height) {
        return CyliderCollisionMultiple(originX, originY, originZ, radius, height, this.faces);
    }
}

// Exports the Rect class as the default export
export default Rect;