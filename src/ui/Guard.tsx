import { Component, type ReactNode } from 'react'
/** If something inside breaks, `or` shows in its place and the rest of the site stays up. */
export class Guard extends Component<{ children: ReactNode; or: ReactNode }, { bad: boolean }> {
  state = { bad: false }
  static getDerivedStateFromError() { return { bad: true } }
  componentDidCatch(e: unknown) { console.error(e) }
  render() { return this.state.bad ? this.props.or : this.props.children }
}
