
const ThinkingDots = () => {
  return (
    <div className="flex items-center space-x-2 h-6 justify-center">
      <div className="flex space-x-1.5">
        <div className="h-2 w-2 bg-primary rounded-full animate-bounce [animation-delay:-0.3s]"></div>
        <div className="h-2 w-2 bg-primary/80 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
        <div className="h-2 w-2 bg-primary/50 rounded-full animate-bounce"></div>
      </div>
    </div>
  );
};

export default ThinkingDots;
