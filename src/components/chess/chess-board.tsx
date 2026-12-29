'use client';

import React, { useEffect, useMemo, useState } from "react";
import {
    Chessboard as ReactChessboard,
    defaultPieces,
    type ChessboardOptions,
} from "react-chessboard";
import { BOARD_THEMES, BoardThemeKey } from "@/lib/chess/board-themes";
import { cn } from "@/utilities/ui";

// Define the props our wrapper component accepts
export interface ChessBoardProps {
    position: string;
    boardWidth?: number;
    boardOrientation?: 'white' | 'black';
    boardTheme?: BoardThemeKey;
    pieces?: ChessboardOptions['pieces'];
    customDarkSquareStyle?: React.CSSProperties;
    customLightSquareStyle?: React.CSSProperties;
    customSquareStyles?: Record<string, React.CSSProperties>;
    squareStyles?: Record<string, React.CSSProperties>;
    customBoardStyle?: React.CSSProperties;
    boardStyle?: React.CSSProperties;
    customArrows?: Array<[string, string, string?]>;
    arrows?: any[];
    showBoardNotation?: boolean;
    showNotation?: boolean;
    arePiecesDraggable?: boolean;
    allowDragging?: boolean;
    canDragPiece?: ChessboardOptions['canDragPiece'];
    animationDurationInMs?: number;
    dragActivationDistance?: number;
    onPieceDrop?: (args: { sourceSquare: string; targetSquare: string | null; piece: any }) => boolean;
    onSquareClick?: (square: string) => void;
    onSquareRightClick?: (square: string) => void;
    onPieceClick?: ChessboardOptions['onPieceClick'];
    className?: string;
}

export function ChessBoard(props: ChessBoardProps) {
    const {
        position,
        boardWidth,
        boardOrientation = 'white',
        boardTheme = 'tournament',
        pieces,
        customDarkSquareStyle,
        customLightSquareStyle,
        customSquareStyles,
        squareStyles,
        customBoardStyle,
        boardStyle,
        customArrows,
        arrows,
        showBoardNotation = true,
        showNotation,
        arePiecesDraggable = false,
        allowDragging,
        canDragPiece,
        animationDurationInMs = 200,
        dragActivationDistance = 4,
        onPieceDrop,
        onSquareClick,
        onSquareRightClick,
        onPieceClick,
        className,
    } = props;

    // Resolve theme colors
    const themeColors = BOARD_THEMES[boardTheme] || BOARD_THEMES.tournament;

    const darkStyle = useMemo(() => {
        return customDarkSquareStyle || { backgroundColor: themeColors.dark };
    }, [customDarkSquareStyle, themeColors.dark]);

    const lightStyle = useMemo(() => {
        return customLightSquareStyle || { backgroundColor: themeColors.light };
    }, [customLightSquareStyle, themeColors.light]);

    // Map component props to the library's options format
    const [ready, setReady] = useState(false);
    useEffect(() => { setReady(true); }, []);

    // A hidden homework board must never supply dimensions for another board.
    const boardId = React.useId().replace(/[^a-zA-Z0-9_-]/g, "_");
    const chessboardOptions: ChessboardOptions = {
        id: "board-" + boardId,
        position,
        boardOrientation,
        allowDragging: allowDragging ?? arePiecesDraggable,
        canDragPiece,
        animationDurationInMs,
        dragActivationDistance,
        darkSquareStyle: darkStyle,
        lightSquareStyle: lightStyle,
        squareStyles: customSquareStyles || squareStyles,
        boardStyle: customBoardStyle || boardStyle,
        arrows: (customArrows || arrows) as any,
        showNotation: showNotation ?? showBoardNotation ?? true,
        pieces: pieces || defaultPieces,
        onPieceDrop: (args) => {
            if (onPieceDrop) {
                return onPieceDrop(args);
            }
            return true;
        },
        onSquareClick: (args) => {
            if (onSquareClick) {
                onSquareClick(args.square);
            }
        },
        onPieceClick,
        onSquareRightClick: (args) => {
            if (onSquareRightClick) {
                onSquareRightClick(args.square);
            }
        }
    };

    return (
        <div
            data-testid="chessboard"
            data-ready={ready}
            data-position={position}
            data-orientation={boardOrientation}
            className={cn(
                "w-full max-w-[600px] mx-auto rounded-xl overflow-hidden shadow-2xl border border-border/80 transition-shadow duration-300 select-none touch-none",
                className
            )}
            style={boardWidth ? { width: boardWidth, height: boardWidth } : undefined}
        >
            <ReactChessboard options={chessboardOptions} />
        </div>
    );
}

export default ChessBoard;
