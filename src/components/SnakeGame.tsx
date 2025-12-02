import { useState, useEffect, useCallback, useRef } from 'react';
import './SnakeGame.css';

// 游戏配置
const GRID_SIZE = 20;
const CELL_SIZE = 20;
const INITIAL_SPEED = 150;
const SPEED_INCREMENT = 5;
const MIN_SPEED = 50;

// 方向类型
type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

// 坐标类型
interface Position {
  x: number;
  y: number;
}

// 游戏状态
type GameStatus = 'idle' | 'playing' | 'paused' | 'gameOver';

const SnakeGame = () => {
  // 初始蛇的位置
  const getInitialSnake = (): Position[] => [
    { x: 10, y: 10 },
    { x: 9, y: 10 },
    { x: 8, y: 10 },
  ];

  // 生成随机食物位置
  const generateFood = (snake: Position[]): Position => {
    let newFood: Position;
    do {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
    } while (snake.some(segment => segment.x === newFood.x && segment.y === newFood.y));
    return newFood;
  };

  const [snake, setSnake] = useState<Position[]>(getInitialSnake());
  const [food, setFood] = useState<Position>(() => generateFood(getInitialSnake()));
  const [direction, setDirection] = useState<Direction>('RIGHT');
  const [gameStatus, setGameStatus] = useState<GameStatus>('idle');
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(() => {
    const saved = localStorage.getItem('snakeHighScore');
    return saved ? parseInt(saved, 10) : 0;
  });
  const [speed, setSpeed] = useState(INITIAL_SPEED);

  const directionRef = useRef(direction);
  const gameLoopRef = useRef<number | null>(null);

  // 更新方向引用
  useEffect(() => {
    directionRef.current = direction;
  }, [direction]);

  // 检查碰撞
  const checkCollision = useCallback((head: Position, snakeBody: Position[]): boolean => {
    // 撞墙
    if (head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE) {
      return true;
    }
    // 撞自己（不包括头部）
    return snakeBody.slice(1).some(segment => segment.x === head.x && segment.y === head.y);
  }, []);

  // 游戏主循环
  const gameLoop = useCallback(() => {
    setSnake(prevSnake => {
      const head = { ...prevSnake[0] };
      const currentDirection = directionRef.current;

      // 根据方向移动蛇头
      switch (currentDirection) {
        case 'UP':
          head.y -= 1;
          break;
        case 'DOWN':
          head.y += 1;
          break;
        case 'LEFT':
          head.x -= 1;
          break;
        case 'RIGHT':
          head.x += 1;
          break;
      }

      // 检查碰撞
      if (checkCollision(head, prevSnake)) {
        setGameStatus('gameOver');
        return prevSnake;
      }

      const newSnake = [head, ...prevSnake];

      // 检查是否吃到食物
      if (head.x === food.x && head.y === food.y) {
        setScore(prev => {
          const newScore = prev + 10;
          if (newScore > highScore) {
            setHighScore(newScore);
            localStorage.setItem('snakeHighScore', newScore.toString());
          }
          return newScore;
        });
        setFood(generateFood(newSnake));
        // 加速
        setSpeed(prev => Math.max(MIN_SPEED, prev - SPEED_INCREMENT));
      } else {
        newSnake.pop();
      }

      return newSnake;
    });
  }, [food, checkCollision, highScore]);

  // 游戏循环控制
  useEffect(() => {
    if (gameStatus === 'playing') {
      gameLoopRef.current = window.setInterval(gameLoop, speed);
    }
    return () => {
      if (gameLoopRef.current) {
        clearInterval(gameLoopRef.current);
      }
    };
  }, [gameStatus, gameLoop, speed]);

  // 键盘控制
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameStatus !== 'playing' && gameStatus !== 'paused') {
        if (e.key === ' ' || e.key === 'Enter') {
          startGame();
        }
        return;
      }

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (directionRef.current !== 'DOWN') {
            setDirection('UP');
          }
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (directionRef.current !== 'UP') {
            setDirection('DOWN');
          }
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (directionRef.current !== 'RIGHT') {
            setDirection('LEFT');
          }
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (directionRef.current !== 'LEFT') {
            setDirection('RIGHT');
          }
          break;
        case ' ':
          if (gameStatus === 'playing') {
            setGameStatus('paused');
          } else if (gameStatus === 'paused') {
            setGameStatus('playing');
          }
          break;
        case 'Escape':
          resetGame();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameStatus]);

  // 开始游戏
  const startGame = () => {
    setSnake(getInitialSnake());
    setFood(generateFood(getInitialSnake()));
    setDirection('RIGHT');
    setScore(0);
    setSpeed(INITIAL_SPEED);
    setGameStatus('playing');
  };

  // 重置游戏
  const resetGame = () => {
    setSnake(getInitialSnake());
    setFood(generateFood(getInitialSnake()));
    setDirection('RIGHT');
    setScore(0);
    setSpeed(INITIAL_SPEED);
    setGameStatus('idle');
  };

  // 移动端控制
  const handleDirectionClick = (newDirection: Direction) => {
    if (gameStatus !== 'playing') return;

    const opposites: Record<Direction, Direction> = {
      UP: 'DOWN',
      DOWN: 'UP',
      LEFT: 'RIGHT',
      RIGHT: 'LEFT',
    };

    if (directionRef.current !== opposites[newDirection]) {
      setDirection(newDirection);
    }
  };

  return (
    <div className="game-container">
      <h1 className="game-title">🐍 贪食蛇</h1>

      <div className="score-board">
        <div className="score">
          <span className="label">分数</span>
          <span className="value">{score}</span>
        </div>
        <div className="score">
          <span className="label">最高分</span>
          <span className="value">{highScore}</span>
        </div>
      </div>

      <div
        className="game-board"
        style={{
          width: GRID_SIZE * CELL_SIZE,
          height: GRID_SIZE * CELL_SIZE,
        }}
      >
        {/* 蛇身 */}
        {snake.map((segment, index) => (
          <div
            key={index}
            className={`snake-segment ${index === 0 ? 'snake-head' : ''}`}
            style={{
              left: segment.x * CELL_SIZE,
              top: segment.y * CELL_SIZE,
              width: CELL_SIZE - 2,
              height: CELL_SIZE - 2,
            }}
          />
        ))}

        {/* 食物 */}
        <div
          className="food"
          style={{
            left: food.x * CELL_SIZE,
            top: food.y * CELL_SIZE,
            width: CELL_SIZE - 2,
            height: CELL_SIZE - 2,
          }}
        />

        {/* 游戏状态覆盖层 */}
        {gameStatus === 'idle' && (
          <div className="overlay">
            <p>按 <kbd>空格</kbd> 或 <kbd>Enter</kbd> 开始</p>
            <button onClick={startGame} className="start-btn">开始游戏</button>
          </div>
        )}

        {gameStatus === 'paused' && (
          <div className="overlay">
            <p>游戏暂停</p>
            <button onClick={() => setGameStatus('playing')} className="start-btn">继续</button>
          </div>
        )}

        {gameStatus === 'gameOver' && (
          <div className="overlay game-over">
            <h2>游戏结束!</h2>
            <p>最终得分: {score}</p>
            {score === highScore && score > 0 && <p className="new-record">🎉 新纪录!</p>}
            <button onClick={startGame} className="start-btn">再来一局</button>
          </div>
        )}
      </div>

      {/* 移动端控制 */}
      <div className="mobile-controls">
        <div className="control-row">
          <button
            className="control-btn"
            onClick={() => handleDirectionClick('UP')}
            disabled={gameStatus !== 'playing'}
          >
            ↑
          </button>
        </div>
        <div className="control-row">
          <button
            className="control-btn"
            onClick={() => handleDirectionClick('LEFT')}
            disabled={gameStatus !== 'playing'}
          >
            ←
          </button>
          <button
            className="control-btn"
            onClick={() => handleDirectionClick('DOWN')}
            disabled={gameStatus !== 'playing'}
          >
            ↓
          </button>
          <button
            className="control-btn"
            onClick={() => handleDirectionClick('RIGHT')}
            disabled={gameStatus !== 'playing'}
          >
            →
          </button>
        </div>
      </div>

      <div className="instructions">
        <p>使用 <kbd>↑</kbd> <kbd>↓</kbd> <kbd>←</kbd> <kbd>→</kbd> 或 <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> 控制方向</p>
        <p><kbd>空格</kbd> 暂停/继续 | <kbd>Esc</kbd> 重置</p>
      </div>
    </div>
  );
};

export default SnakeGame;
