/**
 * 顶层错误边界。
 *
 * 纯前端工具最怕「白屏」：用户看不出发生了什么，也不知道数据还在不在。
 * 这里兜住渲染期异常，明确告诉用户「本机数据没有丢」，并给出重试入口。
 * 注意：React 的错误边界只捕获渲染/生命周期错误，不捕获事件回调与异步错误——
 * 那些由各处的 try/catch 处理，这里不假装全能。
 */
import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
}

interface State {
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // 不上传、不请求：仅留在控制台，便于用户自查或反馈
    console.error('[CoDose] 渲染异常', error, info.componentStack)
  }

  private reload = () => {
    window.location.reload()
  }

  private dismiss = () => {
    this.setState({ error: null })
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children

    return (
      <div className="crash" role="alert">
        <div className="crash__card">
          <div className="crash__badge" aria-hidden>
            !
          </div>
          <h1 className="crash__title">页面出了点问题</h1>
          <p className="crash__body">
            你的用药与饮食记录仍然保存在本机，没有上传，也没有丢失。可以先重试；
            如果反复出现，把下面的错误信息复制给开发者。
          </p>
          <div className="crash__actions">
            <button className="btn btn--primary btn--sm" onClick={this.reload}>
              重新加载
            </button>
            <button className="btn btn--ghost btn--sm" onClick={this.dismiss}>
              尝试继续
            </button>
          </div>
          <details className="crash__detail">
            <summary>错误详情</summary>
            <pre>{error.message}</pre>
            <pre>{error.stack?.split('\n').slice(0, 8).join('\n')}</pre>
          </details>
        </div>
      </div>
    )
  }
}
