export class RowData {
    height: number;
    currentXOffset: number;
    currentYPosition: number;

    constructor(height: number, currentYPosition: number) {
        this.height = height;
        this.currentXOffset = 0;
        this.currentYPosition = currentYPosition;
    }
}